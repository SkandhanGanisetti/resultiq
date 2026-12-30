import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { noticeSchema } from '../src/validators/notices.validator.js';

const valid = { title: 'Mid term result arrived', message: 'Results are now on your portal.' };
const messages = (result) => result.error.issues.map((issue) => issue.message);

describe('notice input', () => {
  it('accepts a notice and fills in the defaults', () => {
    const result = noticeSchema.safeParse(valid);
    assert.ok(result.success);
    assert.equal(result.data.category, 'general');
    assert.equal(result.data.isPinned, false);
    assert.equal(result.data.expiresOn, undefined);
  });

  it('trims the title and message', () => {
    const result = noticeSchema.parse({ title: '  Exam postponed  ', message: '  New date soon.  ' });
    assert.equal(result.title, 'Exam postponed');
    assert.equal(result.message, 'New date soon.');
  });

  it('rejects a missing, short or very long title and message', () => {
    assert.ok(!noticeSchema.safeParse({ message: valid.message }).success);
    assert.ok(messages(noticeSchema.safeParse({ ...valid, title: 'ab' })).includes('Title must be at least 3 characters'));
    assert.ok(!noticeSchema.safeParse({ ...valid, title: 'x'.repeat(151) }).success);
    assert.ok(!noticeSchema.safeParse({ ...valid, message: 'hey' }).success);
    assert.ok(!noticeSchema.safeParse({ ...valid, message: 'x'.repeat(2001) }).success);
  });

  it('accepts only the known categories', () => {
    for (const category of ['general', 'result', 'exam', 'schedule', 'urgent']) {
      assert.ok(noticeSchema.safeParse({ ...valid, category }).success, category);
    }
    assert.ok(!noticeSchema.safeParse({ ...valid, category: 'party' }).success);
  });

  it('accepts a real expiry date and treats an empty one as no expiry', () => {
    assert.ok(noticeSchema.safeParse({ ...valid, expiresOn: '2027-01-15' }).success);
    assert.equal(noticeSchema.parse({ ...valid, expiresOn: '' }).expiresOn, undefined);
    assert.equal(noticeSchema.parse({ ...valid, expiresOn: null }).expiresOn, undefined);
  });

  it('rejects dates that are badly written or do not exist', () => {
    assert.ok(!noticeSchema.safeParse({ ...valid, expiresOn: '15-01-2027' }).success);
    assert.ok(!noticeSchema.safeParse({ ...valid, expiresOn: '2026-02-31' }).success);
    assert.ok(!noticeSchema.safeParse({ ...valid, expiresOn: 'tomorrow' }).success);
  });

  it('only allows true or false for pinned', () => {
    assert.ok(noticeSchema.safeParse({ ...valid, isPinned: true }).success);
    assert.ok(!noticeSchema.safeParse({ ...valid, isPinned: 'yes' }).success);
  });
});
