import test from 'node:test';
import assert from 'node:assert/strict';
import { ACCOUNT_KEY, authenticate, currentSession, endSession, recoverAccount, registerAccount, startSession } from '../src/js/auth.js';

function memoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) };
}

test('registers local account, rejects password mismatch, logs in, and recovers with backup code', async () => {
  const store = memoryStorage();
  const sessions = memoryStorage();
  const input = { name: 'Nguyễn An', email: 'AN@example.com', password: 'MyLongPass!123', confirmPassword: 'MyLongPass!123' };
  await assert.rejects(registerAccount({ ...input, confirmPassword: 'MyLongPass!124' }, store), { code: 'password_mismatch' });
  await assert.rejects(registerAccount({ ...input, password: 'short1!', confirmPassword: 'short1!' }, store), { code: 'weak_password' });
  await assert.rejects(registerAccount({ ...input, password: 'LettersOnly!', confirmPassword: 'LettersOnly!' }, store), { code: 'password_policy' });
  await assert.rejects(registerAccount({ ...input, password: '12345678!', confirmPassword: '12345678!' }, store), { code: 'password_policy' });
  await assert.rejects(registerAccount({ ...input, password: 'Letters123', confirmPassword: 'Letters123' }, store), { code: 'password_policy' });

  const { user, recoveryCode } = await registerAccount(input, store);
  await assert.rejects(registerAccount(input, store), { code: 'email_exists' });
  assert.equal(user.email, 'an@example.com');
  assert.match(recoveryCode, /^[A-F0-9]{4}(?:-[A-F0-9]{4}){9}$/);
  assert.equal(JSON.stringify(user).includes(input.password), false);
  assert.equal(JSON.stringify(store.getItem(ACCOUNT_KEY)).includes(input.password), false);
  await assert.rejects(authenticate({ email: input.email, password: 'wrong-password' }, store), { code: 'invalid_login' });
  assert.equal((await authenticate({ email: input.email, password: input.password }, store)).id, user.id);

  await assert.rejects(recoverAccount({ email: input.email, recoveryCode: '0000', password: 'NewPass+1234', confirmPassword: 'NewPass+1234' }, store), { code: 'invalid_recovery' });
  await recoverAccount({ email: input.email, recoveryCode, password: 'NewPass+1234', confirmPassword: 'NewPass+1234' }, store);
  await assert.rejects(authenticate({ email: input.email, password: input.password }, store), { code: 'invalid_login' });
  assert.equal((await authenticate({ email: input.email, password: 'NewPass+1234' }, store)).id, user.id);

  startSession(user, sessions);
  assert.equal(currentSession(store, sessions).id, user.id);
  endSession(sessions);
  assert.equal(currentSession(store, sessions), null);
});
