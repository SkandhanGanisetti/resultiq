import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';

const SECRET = 'a-test-secret-that-is-long-enough-123';
let authenticate;
let authorize;
let errorHandler;

before(async () => {
  // The config reads these when it is first imported.
  process.env.DATABASE_URL = 'postgresql://unused:unused@localhost:5432/unused';
  process.env.JWT_SECRET = SECRET;
  process.env.NODE_ENV = 'test';
  ({ authenticate, authorize } = await import('../src/middleware/auth.js'));
  ({ errorHandler } = await import('../src/middleware/errorHandler.js'));
});

const run = (middleware, req) => {
  let received;
  middleware(req, {}, (err) => {
    received = err;
  });
  return received;
};

const withToken = (token) => ({ headers: { authorization: `Bearer ${token}` } });

describe('authenticate', () => {
  it('lets a valid token through and attaches the user', () => {
    const token = jwt.sign({ sub: 7, role: 'admin' }, SECRET);
    const req = withToken(token);
    assert.equal(run(authenticate, req), undefined);
    assert.deepEqual(req.user, { id: 7, role: 'admin' });
  });

  it('answers 401 when there is no token or the wrong scheme', () => {
    assert.equal(run(authenticate, { headers: {} }).statusCode, 401);
    assert.equal(run(authenticate, { headers: { authorization: 'Basic abc' } }).statusCode, 401);
  });

  it('rejects a token signed with another secret', () => {
    const token = jwt.sign({ sub: 1, role: 'admin' }, 'another-secret');
    assert.equal(run(authenticate, withToken(token)).name, 'JsonWebTokenError');
  });

  it('rejects an expired token', () => {
    const token = jwt.sign({ sub: 1, role: 'admin' }, SECRET, { expiresIn: -10 });
    assert.equal(run(authenticate, withToken(token)).name, 'TokenExpiredError');
  });

  it('rejects a token whose payload was changed', () => {
    const token = jwt.sign({ sub: 2, role: 'student' }, SECRET);
    const [head, , signature] = token.split('.');
    const forged = Buffer.from(JSON.stringify({ sub: 2, role: 'admin' })).toString('base64url');
    assert.equal(run(authenticate, withToken(`${head}.${forged}.${signature}`)).name, 'JsonWebTokenError');
  });
});

describe('authorize', () => {
  it('allows a listed role', () => {
    assert.equal(run(authorize('admin'), { user: { role: 'admin' } }), undefined);
  });

  it('answers 403 for another role or no user', () => {
    assert.equal(run(authorize('admin'), { user: { role: 'student' } }).statusCode, 403);
    assert.equal(run(authorize('admin'), {}).statusCode, 403);
  });
});

describe('errorHandler', () => {
  const handle = (err) => {
    const out = {};
    const res = {
      status(code) {
        out.status = code;
        return this;
      },
      json(body) {
        out.body = body;
      },
    };
    errorHandler(err, {}, res, () => {});
    return out;
  };

  it('turns an expired token into a 401 with a clear message', () => {
    const out = handle({ name: 'TokenExpiredError' });
    assert.equal(out.status, 401);
    assert.match(out.body.message, /expired/i);
  });

  it('explains a duplicate enrollment number as a 409', () => {
    const out = handle({ code: '23505', constraint: 'students_enrollment_no_key' });
    assert.equal(out.status, 409);
    assert.match(out.body.message, /enrollment number already exists/);
  });

  it('turns a foreign key violation into a 409 and a check violation into a 400', () => {
    assert.equal(handle({ code: '23503' }).status, 409);
    assert.equal(handle({ code: '23514' }).status, 400);
  });

  it('keeps the status and field errors of an app error', () => {
    const out = handle({ statusCode: 400, message: 'Validation failed', errors: [{ field: 'x' }] });
    assert.equal(out.status, 400);
    assert.deepEqual(out.body.errors, [{ field: 'x' }]);
    assert.equal(out.body.success, false);
  });
});
