import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseCsv, toCsv } from '../src/utils/csv.js';

describe('parseCsv', () => {
  it('reads plain rows with Unix and Windows line endings', () => {
    assert.deepEqual(parseCsv('a,b\n1,2\n'), [['a', 'b'], ['1', '2']]);
    assert.deepEqual(parseCsv('a,b\r\n1,2\r\n'), [['a', 'b'], ['1', '2']]);
  });

  it('keeps commas, quotes and new lines inside quoted fields', () => {
    assert.deepEqual(parseCsv('"Doe, John","say ""hi"""\n'), [['Doe, John', 'say "hi"']]);
    assert.deepEqual(parseCsv('"line1\nline2",x\n'), [['line1\nline2', 'x']]);
  });

  it('ignores a leading byte order mark', () => {
    assert.deepEqual(parseCsv('\uFEFFa,b\n'), [['a', 'b']]);
  });

  it('keeps blank lines so row numbers match the file', () => {
    assert.equal(parseCsv('a\n\nb\n').length, 3);
  });

  it('keeps empty cells', () => {
    assert.deepEqual(parseCsv('a,,c\n'), [['a', '', 'c']]);
  });
});

describe('toCsv', () => {
  it('starts with a byte order mark and uses CRLF line endings', () => {
    const text = toCsv([['a', 'b'], [1, 2]]);
    assert.ok(text.startsWith('\uFEFF'));
    assert.equal(text.slice(1), 'a,b\r\n1,2\r\n');
  });

  it('quotes cells that contain commas, quotes or new lines', () => {
    assert.equal(toCsv([['Doe, John']]).slice(1), '"Doe, John"\r\n');
    assert.equal(toCsv([['say "hi"']]).slice(1), '"say ""hi"""\r\n');
    assert.equal(toCsv([['a\nb']]).slice(1), '"a\nb"\r\n');
  });

  it('prints empty cells for null and undefined, but keeps zero', () => {
    assert.equal(toCsv([[null, undefined, 0]]).slice(1), ',,0\r\n');
  });

  it('stops spreadsheet formulas from running', () => {
    for (const text of ['=SUM(A1)', '+1', '-1', '@cmd']) {
      assert.ok(toCsv([[text]]).slice(1).startsWith(`'${text[0]}`), text);
    }
  });

  it('can be read back by parseCsv', () => {
    const rows = [['Name', 'Marks'], ['Doe, "JD"', '88'], ['Ravi', '']];
    assert.deepEqual(parseCsv(toCsv(rows)), rows);
  });
});
