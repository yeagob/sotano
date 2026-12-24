import { readFileSync, writeFileSync } from 'node:fs';

const MAX_LINES = 300;
const CONTENTS_LIMIT = 50;

function sections(lines) {
  const found = [];
  const seen = new Map();
  let fenced = false;
  lines.forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const match = !fenced && /^(#{1,6})\s+(.+?)\s*$/.exec(line);
    if (!match) return;
    const title = match[2].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '');
    const base = title.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
    const repeat = seen.get(base) ?? 0;
    seen.set(base, repeat + 1);
    if (match[1].length === 2) found.push({ title, index, slug: repeat ? `${base}-${repeat}` : base });
  });
  return found;
}

let failed = false;
for (const file of process.argv.slice(2)) {
  const source = readFileSync(file, 'utf8');
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  let lines = source.split(/\r?\n/);
  const old = sections(lines);
  const at = old.findIndex(s => s.title === 'Contents');
  if (at >= 0) lines.splice(old[at].index, (old[at + 1]?.index ?? lines.length) - old[at].index);
  const body = sections(lines);
  if (body.length > 1) {
    const start = body[0].index;
    const size = body.length + 3;
    const list = body.map(s => `- [${s.title}](#${s.slug}) · line ${s.index + size + 1}`);
    lines.splice(start, 0, '## Contents', '', ...list, '');
    if (start + size > CONTENTS_LIMIT) {
      console.error(`${file}: the contents end at line ${start + size}, limit ${CONTENTS_LIMIT}`);
      failed = true;
    }
  }
  const count = lines.at(-1) === '' ? lines.length - 1 : lines.length;
  if (count > MAX_LINES) {
    console.error(`${file}: ${count} lines, limit ${MAX_LINES}`);
    failed = true;
  }
  const result = lines.join(eol);
  if (result !== source) writeFileSync(file, result);
}
process.exitCode = failed ? 1 : 0;
