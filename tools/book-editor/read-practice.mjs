#!/usr/bin/env node
// Read one complete practice using the editor's parser and the game's own item catalogue.
import { createServer } from 'vite';
import { readPractices } from './practices-data.mjs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const id = process.argv[2];
if (!id) { console.error('Usage: node tools/book-editor/read-practice.mjs <practice-id>'); process.exit(2); }
const { items } = readPractices(repo);
const item = items.find(p => p.id === id);
if (!item) { console.error(`Unknown practice ID: ${id}`); process.exit(1); }
const vite = await createServer({ root: repo, configFile: false, server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] }, logLevel: 'silent' });
try {
  const { ITEMS } = await vite.ssrLoadModule('/src/content/items/index.ts');
  const def = ITEMS.find(x => x.id === id);
  if (!def?.icon) throw new Error(`Missing catalogue icon: ${id}`);
  const rows = def.icon.rows, colors = def.icon.palette;
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  const pixels = rows.flatMap((row, y) => [...row].map((c, x) => c === '.' ? '' : `<rect x="${x}" y="${y}" width="1" height="1" fill="${hex(colors[c])}"/>`)).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rows[0].length} ${rows.length}" width="144" height="144" shape-rendering="crispEdges">${pixels}</svg>`;
  const ids = items.map(p => p.id).sort();
  console.log(JSON.stringify({ ...item, bodies: item.tags.filter(t => ['body','mind','emotion','will'].includes(t)), icon: { rows, palette: colors, svg }, nextId: ids[ids.indexOf(id)+1] ?? null }, null, 2));
} finally { await vite.close(); }
