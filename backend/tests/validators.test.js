import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { changePasswordSchema, loginSchema, registerSchema } from '../src/validators/auth.validator.js';
import { saveMarksSchema } from '../src/validators/marks.validator.js';

const messages = (result) => result.error.issues.map((issue) => issue.message);

describe('login input', () => {
  it('accepts an admin or student login', () => {
    assert.ok(loginSchema.safeParse({ username: 'a@b.com', password: 'x', role: 'admin' }).success);
    assert.ok(loginSchema.safeParse({ username: '22B81A0501', password: 'x', role: 'student' }).success);
  });

  it('rejects empty fields and unknown roles', () => {
    const empty = loginSchema.safeParse({ username: '   ', password: '', role: 'admin' });
    assert.ok(messages(empty).includes('Email or enrollment number is required'));
    assert.ok(messages(empty).includes('Password is required'));
    assert.ok(!loginSchema.safeParse({ username: 'a', password: 'b', role: 'owner' }).success);
  });
});

describe('new account input', () => {
  const valid = { username: '22B81A0501', fullName: 'Ananya Reddy', password: 'Student123', role: 'student' };

  it('accepts valid details', () => {
    assert.ok(registerSchema.safeParse(valid).success);
  });

  it('requires a password with at least 8 characters, a letter and a number', () => {
    assert.ok(!registerSchema.safeParse({ ...valid, password: 'Short1' }).success);
    assert.ok(!registerSchema.safeParse({ ...valid, password: '12345678' }).success);
    assert.ok(!registerSchema.safeParse({ ...valid, password: 'abcdefgh' }).success);
  });

  it('does not let a request pick any role other than admin or student', () => {
    assert.ok(!registerSchema.safeParse({ ...valid, role: 'superuser' }).success);
  });
});

describe('change password input', () => {
  it('rejects a new password that matches the current one', () => {
    const result = changePasswordSchema.safeParse({ currentPassword: 'Same1234', newPassword: 'Same1234' });
    assert.ok(!result.success);
    assert.ok(messages(result).includes('The new password must be different from the current one'));
  });

  it('accepts a different, strong password', () => {
    assert.ok(changePasswordSchema.safeParse({ currentPassword: 'Old12345', newPassword: 'New12345' }).success);
  });
});

describe('saving marks', () => {
  const entry = { studentId: 1, examSubjectId: 2, marksObtained: 75 };

  it('accepts entries and marks absence as false by default', () => {
    const result = saveMarksSchema.safeParse({ entries: [entry] });
    assert.ok(result.success);
    assert.equal(result.data.entries[0].isAbsent, false);
  });

  it('accepts an empty mark, used to clear a value', () => {
    assert.ok(saveMarksSchema.safeParse({ entries: [{ ...entry, marksObtained: null }] }).success);
  });

  it('rejects an empty list and marks that are not numbers', () => {
    assert.ok(!saveMarksSchema.safeParse({ entries: [] }).success);
    assert.ok(!saveMarksSchema.safeParse({ entries: [{ ...entry, marksObtained: 'abc' }] }).success);
  });
});
