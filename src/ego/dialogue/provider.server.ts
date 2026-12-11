import { timingSafeEqual } from 'node:crypto';
import { decodeEgoLines, EGO_BEAT_COUNT, EGO_VERSION, isRecord, parseEgoRequest, type EgoRequest } from './protocol';

const BODY_BYTES = 2048;
const OPENAI_RESPONSES = 'https://api.openai.com/v1/responses';
const WINDOW_SECONDS = 86_400;
const COUNTER_KEY = 'the-roots:ego:private-preview:requests:v1';
// A single atomic spend reservation shared by concurrent processes, retaining no request content or identifier.
const INCR_AND_EXPIRE = "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]); end; return n";
const INSTRUCTIONS = [
  'Write an in-world monologue for an abstract face of spikes in the family-friendly voxel game The Roots.',
  'The face is the Illusion of Separation. It speaks about this one game run, not the player as a person.',
  'Return exactly 10 short plain-language single-sentence narration drafts in order.',
  'Use only facts listed under the evidence code assigned to that moment. Return that exact code for every sentence. If there is no relevant fact, use only its supplied scene and do not invent an event.',
  'Omit unknown or zero facts. No assumptions about real life or private history, labels, advice, judgments, threats, graphic imagery, diagnosis, instructions, links, or markup.',
  'Never invent actions or claim to know a thought. Keep each sentence to 160 characters or fewer.',
  'These are synthetic authoring drafts for human review, never live player text. Neither choice is scored; do not write questions, options or an ending.',
].join(' ');
const evidence = [
  'roots', 'earlyRooms', 'roots-crossroads', 'projectionsBefriended', 'bossAllies',
  'lateRooms', 'allied-shadow', 'caveSteps', 'contact', 'face',
] as const;
const scenes: Readonly<Record<string, string>> = {
  roots: 'The journey began in the Roots.', 'roots-crossroads': 'The Roots has paths up and down.',
  'allied-shadow': 'The synthetic run allied the Shadow to arrive at the Cave.',
  contact: 'The character just reached the face by contact.', face: 'The abstract face is made of spikes and is talking now.',
};

interface Config { key: string; model: string; gate: string; redis: string; redisToken: string; downstreamMax: number }
export interface EgoServerDeps { readonly env: Readonly<Record<string, string | undefined>>; readonly fetch: typeof fetch }

function config(env: EgoServerDeps['env']): Config | null {
  // A key alone must never turn on external inference, and production does not have a supported live switch.
  if (env.VERCEL_ENV !== 'preview' || env.EGO_OPENAI_MODE !== 'private-preview') {
    return null;
  }
  const key = env.OPENAI_API_KEY;
  const model = env.EGO_OPENAI_MODEL;
  const gate = env.EGO_PREVIEW_TOKEN;
  const redis = env.EGO_BUDGET_REDIS_URL;
  const redisToken = env.EGO_BUDGET_REDIS_TOKEN;
  const downstreamMax = Number(env.EGO_PREVIEW_MAX_REQUESTS ?? 10);
  if (!key || !model || !/^[a-z0-9][a-z0-9._-]{1,63}$/iu.test(model) || !gate || gate.length < 32 ||
      !redis || !redisToken || !Number.isInteger(downstreamMax) || downstreamMax < 1 || downstreamMax > 30) {
    return null;
  }
  try {
    const url = new URL(redis);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
      return null;
    }
  } catch {
    return null;
  }
  return { key, model, gate, redis, redisToken, downstreamMax };
}

function authorized(request: Request, token: string): boolean {
  const header = request.headers.get('authorization');
  if (!header || header.length !== token.length + 7) {
    return false;
  }
  const found = Buffer.from(header);
  const expected = Buffer.from('Bearer ' + token);
  return found.length === expected.length && timingSafeEqual(found, expected);
}

function reply(code: number, body: object): Response {
  return Response.json(body, { status: code, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

async function bodyOf(request: Request): Promise<unknown> {
  const length = request.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > BODY_BYTES)) {
    return null;
  }
  const reader = request.body?.getReader();
  if (!reader) {
    return null;
  }
  let size = 0;
  let body = '';
  try {
    const textDecoder = new TextDecoder('utf-8', { fatal: true });
    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      size += value.byteLength;
      if (size > BODY_BYTES) {
        void reader.cancel().catch(() => undefined);
        return null;
      }
      body += textDecoder.decode(value, { stream: true });
    }
    return JSON.parse(body + textDecoder.decode());
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

async function reserve(deps: EgoServerDeps, c: Config): Promise<'reserved' | 'spent' | 'unavailable'> {
  try {
    const result = await deps.fetch(c.redis, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(700),
      headers: { Authorization: 'Bearer ' + c.redisToken, 'Content-Type': 'application/json' },
      body: JSON.stringify(['EVAL', INCR_AND_EXPIRE, '1', COUNTER_KEY, String(WINDOW_SECONDS)]),
    });
    if (!result.ok) {
      return 'unavailable';
    }
    const json: unknown = await result.json();
    if (!isRecord(json) || typeof json.result !== 'number' || !Number.isSafeInteger(json.result) || json.result < 1) {
      return 'unavailable';
    }
    return json.result > c.downstreamMax ? 'spent' : 'reserved';
  } catch {
    return 'unavailable';
  }
}

export function egoProviderPayload(c: Pick<Config, 'model'>, input: EgoRequest) {
  return {
    model: c.model, store: false, max_output_tokens: 2100, instructions: INSTRUCTIONS,
    input: JSON.stringify({ locale: input.locale, moments: evidence.map(code => ({ code, evidence: scenes[code] ?? input.facts[code as keyof typeof input.facts] })) }),
    text: { format: { type: 'json_schema', name: 'ego_reflection', strict: true, schema: {
      type: 'object', additionalProperties: false, required: ['lines'],
      properties: { lines: { type: 'array', minItems: EGO_BEAT_COUNT, maxItems: EGO_BEAT_COUNT, items: {
        type: 'object', additionalProperties: false, required: ['evidence', 'text'],
        properties: { evidence: { type: 'string', enum: [...evidence] }, text: { type: 'string' } },
      } } },
    } } },
  };
}

function output(raw: unknown) {
  if (!isRecord(raw) || raw.status !== 'completed' || !Array.isArray(raw.output)) {
    return null;
  }
  const messages = raw.output.filter(x => isRecord(x) && x.type === 'message');
  if (messages.length !== 1 || !Array.isArray(messages[0].content) || messages[0].content.length !== 1) {
    return null;
  }
  const content = messages[0].content[0];
  if (!isRecord(content) || content.type !== 'output_text' || typeof content.text !== 'string' || content.text.length > 5000) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(content.text);
    if (!isRecord(parsed) || Object.keys(parsed).length !== 1 || !Array.isArray(parsed.lines) || parsed.lines.length !== evidence.length ||
        !parsed.lines.every((line, i) => isRecord(line) && Object.keys(line).length === 2 && line.evidence === evidence[i])) {
      return null;
    }
    const lines = decodeEgoLines({ lines: parsed.lines.map((line) => line.text) });
    return lines?.map((text, i) => ({ evidence: evidence[i], text })) ?? null;
  } catch {
    return null;
  }
}

/** No logs, cookies, external profile, user ID, IP forwarding, untrusted prompt strings or provider retry. */
export async function handleEgoReflection(request: Request, deps: EgoServerDeps): Promise<Response> {
  if (request.method !== 'POST') {
    return reply(405, { code: 'method' });
  }
  const c = config(deps.env);
  if (!c || !authorized(request, c.gate)) {
    return reply(404, { code: 'offline' });
  }
  // This is a private server-to-server route, not a CORS/browser-auth surface.
  if (request.headers.has('origin') || request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return reply(415, { code: 'body' });
  }
  const input = parseEgoRequest(await bodyOf(request));
  if (!input) {
    return reply(400, { code: 'body' });
  }
  const available = await reserve(deps, c);
  if (available !== 'reserved') {
    return reply(available === 'spent' ? 429 : 503, { code: 'budget' });
  }
  try {
    const result = await deps.fetch(OPENAI_RESPONSES, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(3300),
      headers: { Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(egoProviderPayload(c, input)),
    });
    const lines = result.ok ? output(await result.json()) : null;
    return lines ? reply(200, { version: EGO_VERSION, lines }) : reply(503, { code: 'offline' });
  } catch {
    return reply(503, { code: 'offline' });
  }
}
