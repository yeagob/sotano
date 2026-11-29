// The book files' own layout (src/content/book/book.<lang>.json): pretty-printed with two spaces down to the slots,
// and every panel on one line, `{ "id": ..., "layout": ... }`. The editor writes the files in this layout so a save
// changes only the lines of the panels it touched and the diff stays readable. tests/book-editor-format.test.ts
// checks that the shipped files come back byte for byte.

type Json = unknown;

const isRecord = (v: Json): v is Record<string, Json> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** One panel (or any flat object) on one line: `{ "id": "1-hall-n", "layout": "lesson" }`. */
function inline(v: Json): string {
  if (!isRecord(v)) return JSON.stringify(v);
  const parts = Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${inline(x)}`);
  return parts.length === 0 ? '{}' : `{ ${parts.join(', ')} }`;
}

function pad(n: number): string {
  return ' '.repeat(n);
}

/** A slot object (`{ "north": panel, "south": panel }`) spread over lines, a panel per line. */
function slotLines(slot: Json, indent: number): string {
  if (!isRecord(slot)) return JSON.stringify(slot);
  const entries = Object.entries(slot);
  if (entries.length === 0) return '{}';
  const inner = entries.map(([side, panel]) => `${pad(indent + 2)}${JSON.stringify(side)}: ${inline(panel)}`);
  return `{\n${inner.join(',\n')}\n${pad(indent)}}`;
}

function panelsLines(panels: Json, indent: number): string {
  if (!isRecord(panels)) return JSON.stringify(panels);
  const entries = Object.entries(panels);
  if (entries.length === 0) return '{}';
  const inner = entries.map(([room, slot]) => `${pad(indent + 2)}${JSON.stringify(room)}: ${slotLines(slot, indent + 2)}`);
  return `{\n${inner.join(',\n')}\n${pad(indent)}}`;
}

function pageLines(page: Json, indent: number): string {
  if (!isRecord(page)) return JSON.stringify(page);
  const inner = Object.entries(page).map(([k, v]) => {
    const value = k === 'panels' ? panelsLines(v, indent + 2) : JSON.stringify(v);
    return `${pad(indent + 2)}${JSON.stringify(k)}: ${value}`;
  });
  return `{\n${inner.join(',\n')}\n${pad(indent)}}`;
}

/** The remembered panels: a room per line, its slot inline. */
function easyLines(easy: Json, indent: number): string {
  if (!isRecord(easy)) return JSON.stringify(easy);
  const entries = Object.entries(easy);
  if (entries.length === 0) return '{}';
  const inner = entries.map(([room, slot]) => `${pad(indent + 2)}${JSON.stringify(room)}: ${inline(slot)}`);
  return `{\n${inner.join(',\n')}\n${pad(indent)}}`;
}

/** A whole book file as text, in the files' own layout, ending with a newline. `eol` is the line ending to write. */
export function formatBook(book: Json, eol: '\n' | '\r\n' = '\n'): string {
  if (!isRecord(book)) return JSON.stringify(book, null, 2) + '\n';
  const inner = Object.entries(book).map(([k, v]) => {
    let value: string;
    if (k === 'pages' && Array.isArray(v)) {
      value = v.length === 0 ? '[]' : `[\n${v.map(p => pad(4) + pageLines(p, 4)).join(',\n')}\n  ]`;
    } else if (k === 'easy') {
      value = easyLines(v, 2);
    } else {
      value = JSON.stringify(v);
    }
    return `  ${JSON.stringify(k)}: ${value}`;
  });
  const text = `{\n${inner.join(',\n')}\n}\n`;
  return eol === '\n' ? text : text.replace(/\n/g, '\r\n');
}
