import test from 'node:test';
import assert from 'node:assert/strict';
import { ACCOUNT_KEY, addPhoneToAccount, authenticate, changePassword, currentSession, endSession, issueTemporaryPassword, registerAccount, startSession } from '../src/js/auth.js';

function memoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) };
}

test('registration validates fields, duplicate email and phone, and stores only password hashes', async () => {
  const store = memoryStorage();
  const input = { name: 'Nguyễn An', email: 'AN@example.com', phone: '0912 345 678', password: 'MyLongPass!123', confirmPassword: 'MyLongPass!123' };
  await assert.rejects(registerAccount({ ...input, confirmPassword: 'MyLongPass!124' }, store), { code: 'password_mismatch' });
  await assert.rejects(registerAccount({ ...input, password: 'short1!', confirmPassword: 'short1!' }, store), { code: 'weak_password' });
  await assert.rejects(registerAccount({ ...input, password: 'LettersOnly!', confirmPassword: 'LettersOnly!' }, store), { code: 'password_policy' });
  await assert.rejects(registerAccount({ ...input, password: '12345678!', confirmPassword: '12345678!' }, store), { code: 'password_policy' });
  await assert.rejects(registerAccount({ ...input, password: 'Letters123', confirmPassword: 'Letters123' }, store), { code: 'password_policy' });

  const { user } = await registerAccount(input, store);
  await assert.rejects(registerAccount(input, store), { code: 'email_exists' });
  await assert.rejects(registerAccount({ ...input, email: 'other@example.com', phone: '(0912)-345-678' }, store), { code: 'phone_exists' });
  assert.equal(user.email, 'an@example.com');
  assert.equal(user.phone, '0912345678');
  assert.equal(JSON.stringify(user).includes(input.password), false);
  assert.equal(JSON.stringify(store.getItem(ACCOUNT_KEY)).includes(input.password), false);
  await assert.rejects(authenticate({ email: input.email, password: 'wrong-password' }, store), { code: 'invalid_login' });
  assert.equal((await authenticate({ email: input.email, password: input.password }, store)).id, user.id);
});

test('temporary password is issued for matching email and phone, consumed once, and forces a password change', async () => {
  const store = memoryStorage();
  const input = { name: 'Nguyễn An', email: 'an@example.com', phone: '+84912345678', password: 'MyLongPass!123', confirmPassword: 'MyLongPass!123' };
  const { user } = await registerAccount(input, store);
  await assert.rejects(issueTemporaryPassword({ email: input.email, phone: '0900000000' }, store), { code: 'account_details_mismatch' });
  const { temporaryPassword } = await issueTemporaryPassword({ email: input.email, phone: '0912 345 678' }, store);
  assert.match(temporaryPassword, /^[A-F0-9]{4}(?:-[A-F0-9]{4}){5}$/);
  assert.equal(JSON.stringify(store.getItem(ACCOUNT_KEY)).includes(temporaryPassword), false);

  const temporaryLogin = await authenticate({ email: input.email, password: temporaryPassword }, store);
  assert.equal(temporaryLogin.mustChangePassword, true);
  await assert.rejects(authenticate({ email: input.email, password: temporaryPassword }, store), { code: 'invalid_login' });
  await assert.rejects(changePassword({ userId: user.id, password: 'NewPass!123', confirmPassword: 'NewPass!124' }, store), { code: 'password_mismatch' });
  const updated = await changePassword({ userId: user.id, password: 'NewPass!123', confirmPassword: 'NewPass!123' }, store);
  assert.equal(updated.mustChangePassword, false);
  await assert.rejects(authenticate({ email: input.email, password: input.password }, store), { code: 'invalid_login' });
  assert.equal((await authenticate({ email: input.email, password: 'NewPass!123' }, store)).id, user.id);
});

test('phone can be added to an older account and remains unique', async () => {
  const store = memoryStorage();
  const one = await registerAccount({ name: 'Nguyễn An', email: 'an@example.com', phone: '0912345678', password: 'MyLongPass!123', confirmPassword: 'MyLongPass!123' }, store);
  const two = await registerAccount({ name: 'Trần Bình', email: 'binh@example.com', phone: '0987654321', password: 'MyLongPass!123', confirmPassword: 'MyLongPass!123' }, store);
  const accounts = JSON.parse(store.getItem(ACCOUNT_KEY));
  delete accounts.find((account) => account.id === two.user.id).phone;
  store.setItem(ACCOUNT_KEY, JSON.stringify(accounts));
  assert.throws(() => addPhoneToAccount(two.user.id, '0912 345 678', store), { code: 'phone_exists' });
  assert.equal(addPhoneToAccount(two.user.id, '0900000000', store).phone, '0900000000');
  assert.equal(one.user.phone, '0912345678');
});

test('session helpers return and clear the current local account', async () => {
  const store = memoryStorage(); const sessions = memoryStorage();
  const { user } = await registerAccount({ name: 'Nguyễn An', email: 'an@example.com', phone: '0912345678', password: 'MyLongPass!123', confirmPassword: 'MyLongPass!123' }, store);
  startSession(user, sessions);
  assert.equal(currentSession(store, sessions).id, user.id);
  endSession(sessions);
  assert.equal(currentSession(store, sessions), null);
});
