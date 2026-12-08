import { storageKeyForUser } from './storage.js';

export const ACCOUNT_KEY = 'gpa-calculator.accounts.v1';
export const SESSION_KEY = 'gpa-calculator.session.v1';
export const PASSWORD_ITERATIONS = 600_000;
const encoder = new TextEncoder();

export class AuthError extends Error {
  constructor(code, message) { super(message); this.name = 'AuthError'; this.code = code; }
}

function hex(bytes) { return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join(''); }
function fromHex(value) { return new Uint8Array(value.match(/.{2}/g).map((part) => Number.parseInt(part, 16))); }
function randomHex(byteLength) {
  if (!globalThis.crypto?.getRandomValues) throw new AuthError('crypto_unavailable', 'Trình duyệt chưa hỗ trợ mã ngẫu nhiên an toàn. Hãy mở ứng dụng qua HTTPS hoặc localhost.');
  const bytes = new Uint8Array(byteLength); crypto.getRandomValues(bytes); return hex(bytes);
}
function normalizeEmail(email) { return String(email || '').trim().toLowerCase(); }
function normalizeRecoveryCode(code) { return String(code || '').replace(/[^a-f0-9]/gi, '').toLowerCase(); }
function publicUser(account) { return { id: account.id, name: account.name, email: account.email }; }

function readAccounts(storage) {
  try {
    const value = JSON.parse(storage.getItem(ACCOUNT_KEY) || '[]');
    if (!Array.isArray(value) || value.length > 500) return [];
    return value.filter((account) => account && typeof account.id === 'string' && account.id.length <= 80 && typeof account.email === 'string' && account.email.length <= 254 && typeof account.passwordHash === 'string' && /^[a-f0-9]{64}$/i.test(account.passwordHash) && typeof account.salt === 'string' && /^[a-f0-9]{32}$/i.test(account.salt) && Number.isInteger(account.iterations) && account.iterations >= PASSWORD_ITERATIONS && account.iterations <= 2_000_000);
  } catch { return []; }
}

function writeAccounts(accounts, storage) {
  try { storage.setItem(ACCOUNT_KEY, JSON.stringify(accounts)); }
  catch { throw new AuthError('storage_unavailable', 'Trình duyệt không lưu được tài khoản. Hãy kiểm tra dung lượng hoặc cài đặt quyền riêng tư.'); }
}

function validateCredentials({ email, password, confirmPassword }) {
  const normalized = normalizeEmail(email);
  if (normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new AuthError('invalid_email', 'Nhập địa chỉ email hợp lệ.');
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) throw new AuthError('weak_password', 'Mật khẩu cần từ 8 đến 128 ký tự.');
  if (!/\p{L}/u.test(password) || !/[0-9]/.test(password) || !/[~!@#$%^&*()_+]/.test(password)) {
    throw new AuthError('password_policy', 'Mật khẩu cần có chữ cái, chữ số và ít nhất một ký tự trong ~!@#$%^&*()_+.');
  }
  if (confirmPassword !== undefined && password !== confirmPassword) throw new AuthError('password_mismatch', 'Mật khẩu xác nhận chưa khớp.');
  return normalized;
}

async function derivePasswordHash(password, saltHex, iterations = PASSWORD_ITERATIONS) {
  if (!globalThis.crypto?.subtle) throw new AuthError('crypto_unavailable', 'Trình duyệt chưa hỗ trợ mã hóa cần thiết. Hãy mở ứng dụng qua HTTPS hoặc localhost.');
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations }, key, 256);
  return hex(bits);
}

async function hashRecoveryCode(code) {
  if (!globalThis.crypto?.subtle) throw new AuthError('crypto_unavailable', 'Trình duyệt chưa hỗ trợ mã hóa cần thiết. Hãy mở ứng dụng qua HTTPS hoặc localhost.');
  return hex(await crypto.subtle.digest('SHA-256', encoder.encode(normalizeRecoveryCode(code))));
}

function sameHash(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

function makeRecoveryCode() {
  const raw = randomHex(20);
  return raw.match(/.{1,4}/g).join('-').toUpperCase();
}

export async function registerAccount({ name, email, password, confirmPassword }, storage = globalThis.localStorage) {
  if (!globalThis.crypto?.subtle) throw new AuthError('crypto_unavailable', 'Trình duyệt chưa hỗ trợ mã hóa cần thiết. Hãy mở ứng dụng qua HTTPS hoặc localhost.');
  const normalizedEmail = validateCredentials({ email, password, confirmPassword });
  const displayName = String(name || '').trim();
  if (displayName.length < 2 || displayName.length > 60) throw new AuthError('invalid_name', 'Tên hiển thị cần từ 2 đến 60 ký tự.');
  const accounts = readAccounts(storage);
  if (accounts.some((account) => account.email === normalizedEmail)) throw new AuthError('email_exists', 'Email này đã có tài khoản trên trình duyệt. Hãy đăng nhập hoặc khôi phục mật khẩu.');
  const salt = randomHex(16);
  const recoveryCode = makeRecoveryCode();
  const account = {
    id: crypto.randomUUID?.() || randomHex(16), name: displayName, email: normalizedEmail, salt,
    passwordHash: await derivePasswordHash(password, salt), iterations: PASSWORD_ITERATIONS,
    recoveryHash: await hashRecoveryCode(recoveryCode), createdAt: new Date().toISOString(),
  };
  writeAccounts([...accounts, account], storage);
  return { user: publicUser(account), recoveryCode };
}

export async function authenticate({ email, password }, storage = globalThis.localStorage) {
  const normalizedEmail = normalizeEmail(email);
  const account = readAccounts(storage).find((item) => item.email === normalizedEmail);
  if (!account || typeof password !== 'string') throw new AuthError('invalid_login', 'Email hoặc mật khẩu chưa đúng.');
  const candidate = await derivePasswordHash(password, account.salt, account.iterations);
  if (!sameHash(candidate, account.passwordHash)) throw new AuthError('invalid_login', 'Email hoặc mật khẩu chưa đúng.');
  return publicUser(account);
}

export async function recoverAccount({ email, recoveryCode, password, confirmPassword }, storage = globalThis.localStorage) {
  const normalizedEmail = validateCredentials({ email, password, confirmPassword });
  const accounts = readAccounts(storage);
  const index = accounts.findIndex((item) => item.email === normalizedEmail);
  if (index < 0 || !accounts[index].recoveryHash || !sameHash(await hashRecoveryCode(recoveryCode), accounts[index].recoveryHash)) {
    throw new AuthError('invalid_recovery', 'Email hoặc mã dự phòng chưa đúng.');
  }
  const salt = randomHex(16);
  const previous = accounts[index];
  accounts[index] = { ...previous, salt, passwordHash: await derivePasswordHash(password, salt), iterations: PASSWORD_ITERATIONS, passwordUpdatedAt: new Date().toISOString() };
  writeAccounts(accounts, storage);
  return { user: publicUser(accounts[index]) };
}

export function startSession(user, sessions = globalThis.sessionStorage) {
  sessions.setItem(SESSION_KEY, user.id);
}

export function endSession(sessions = globalThis.sessionStorage) {
  try { sessions.removeItem(SESSION_KEY); } catch { /* Private browsing may block session storage. */ }
}

export function currentSession(storage = globalThis.localStorage, sessions = globalThis.sessionStorage) {
  try {
    const id = sessions.getItem(SESSION_KEY);
    if (!id) return null;
    const account = readAccounts(storage).find((item) => item.id === id);
    return account ? publicUser(account) : null;
  } catch { return null; }
}

export function dataKeyForUser(user) { return storageKeyForUser(user.id); }

export function recoveryCodeText(code) {
  return `Mã khôi phục tài khoản GPA của tôi\n\n${code}\n\nGiữ mã này ở nơi an toàn. Mã có thể dùng lại nếu cần đặt lại mật khẩu.\nMã chỉ hoạt động trên trình duyệt và thiết bị đã tạo tài khoản.`;
}
