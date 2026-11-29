// The book editor (tools/book-editor) writes the book files in their own layout: a save of an unchanged book must
// give back the shipped files byte for byte, so a real edit changes only the lines it touched.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { formatBook } from '../tools/book-editor/src/format';

describe('book editor file format', () => {
  for (const lang of ['en', 'es']) {
    it(`gives back book.${lang}.json unchanged`, () => {
      const text = readFileSync(new URL(`../src/content/book/book.${lang}.json`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
      expect(formatBook(JSON.parse(text))).toBe(text);
    });
  }

  it('keeps the line ending it is given', () => {
    const text = formatBook({ version: 1, language: 'en', pages: [] }, '\r\n');
    expect(text).toBe('{\r\n  "version": 1,\r\n  "language": "en",\r\n  "pages": []\r\n}\r\n');
  });
});
