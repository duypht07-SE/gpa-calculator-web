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
export function normalizePhone(phone) {
  const normalized = String(phone || '').trim().replace(/[\s().-]/g, '');
  return normalized.startsWith('+84') ? `0${normalized.slice(3)}` : normalized;
}
function publicUser(account) {
  return { id: account.id, name: account.name, email: account.email, phone: account.phone || null, mustChangePassword: account.passwordChangeRequired === true };
}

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

function validateEmail(email) {
  const normalized = normalizeEmail(email);
  if (normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new AuthError('invalid_email', 'Nhập địa chỉ email hợp lệ.');
  return normalized;
}

function validatePhone(phone) {
  const normalized = normalizePhone(phone);
  if (!/^\+?[0-9]{9,15}$/.test(normalized)) throw new AuthError('invalid_phone', 'Nhập số điện thoại có 9–15 chữ số; có thể bắt đầu bằng dấu +.');
  return normalized;
}

function validatePassword(password, confirmPassword) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) throw new AuthError('weak_password', 'Mật khẩu cần từ 8 đến 128 ký tự.');
  if (!/\p{L}/u.test(password) || !/[0-9]/.test(password) || !/[~!@#$%^&*()_+]/.test(password)) {
    throw new AuthError('password_policy', 'Mật khẩu cần có chữ cái, chữ số và ít nhất một ký tự trong ~!@#$%^&*()_+.');
  }
  if (confirmPassword !== undefined && password !== confirmPassword) throw new AuthError('password_mismatch', 'Mật khẩu xác nhận chưa khớp.');
}

async function derivePasswordHash(password, saltHex, iterations = PASSWORD_ITERATIONS) {
  if (!globalThis.crypto?.subtle) throw new AuthError('crypto_unavailable', 'Trình duyệt chưa hỗ trợ mã hóa cần thiết. Hãy mở ứng dụng qua HTTPS hoặc localhost.');
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations }, key, 256);
  return hex(bits);
}

export async function registerAccount({ name, email, phone, password, confirmPassword }, storage = globalThis.localStorage) {
  if (!globalThis.crypto?.subtle) throw new AuthError('crypto_unavailable', 'Trình duyệt chưa hỗ trợ mã hóa cần thiết. Hãy mở ứng dụng qua HTTPS hoặc localhost.');
  const normalizedEmail = validateEmail(email);
  const normalizedPhone = validatePhone(phone);
  validatePassword(password, confirmPassword);
  const displayName = String(name || '').trim();
  if (displayName.length < 2 || displayName.length > 60) throw new AuthError('invalid_name', 'Tên hiển thị cần từ 2 đến 60 ký tự.');
  const accounts = readAccounts(storage);
  if (accounts.some((account) => account.email === normalizedEmail)) throw new AuthError('email_exists', 'Email này đã đăng ký. Hãy đăng nhập hoặc dùng email khác.');
  if (accounts.some((account) => account.phone && normalizePhone(account.phone) === normalizedPhone)) throw new AuthError('phone_exists', 'Số điện thoại này đã đăng ký. Hãy đăng nhập hoặc dùng số khác.');
  const salt = randomHex(16);
  const account = {
    id: crypto.randomUUID?.() || randomHex(16), name: displayName, email: normalizedEmail, phone: normalizedPhone, salt,
    passwordHash: await derivePasswordHash(password, salt), iterations: PASSWORD_ITERATIONS,
    passwordChangeRequired: false, createdAt: new Date().toISOString(),
  };
  writeAccounts([...accounts, account], storage);
  return { user: publicUser(account) };
}

export async function authenticate({ email, password }, storage = globalThis.localStorage) {
  const normalizedEmail = normalizeEmail(email);
  const accounts = readAccounts(storage);
  const index = accounts.findIndex((item) => item.email === normalizedEmail);
  if (index < 0 || typeof password !== 'string') throw new AuthError('invalid_login', 'Email hoặc mật khẩu chưa đúng.');
  const account = accounts[index];
  if (account.temporaryPasswordHash && account.temporaryPasswordSalt) {
    const temporaryHash = await derivePasswordHash(password, account.temporaryPasswordSalt, account.temporaryPasswordIterations || account.iterations);
    if (sameHash(temporaryHash, account.temporaryPasswordHash)) {
      delete account.temporaryPasswordHash; delete account.temporaryPasswordSalt; delete account.temporaryPasswordIterations;
      account.passwordChangeRequired = true;
      writeAccounts(accounts, storage);
      return publicUser(account);
    }
  }
  const candidate = await derivePasswordHash(password, account.salt, account.iterations);
  if (!sameHash(candidate, account.passwordHash)) throw new AuthError('invalid_login', 'Email hoặc mật khẩu chưa đúng.');
  return publicUser(account);
}

function sameHash(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

export async function issueTemporaryPassword({ email, phone }, storage = globalThis.localStorage) {
  const normalizedEmail = validateEmail(email);
  const normalizedPhone = validatePhone(phone);
  const accounts = readAccounts(storage);
  const index = accounts.findIndex((account) => account.email === normalizedEmail && account.phone && normalizePhone(account.phone) === normalizedPhone);
  if (index < 0) throw new AuthError('account_details_mismatch', 'Email hoặc số điện thoại chưa khớp với thông tin đã đăng ký.');
  const temporaryPassword = randomHex(12).match(/.{1,4}/g).join('-').toUpperCase();
  const temporaryPasswordSalt = randomHex(16);
  const account = accounts[index];
  account.temporaryPasswordSalt = temporaryPasswordSalt;
  account.temporaryPasswordHash = await derivePasswordHash(temporaryPassword, temporaryPasswordSalt);
  account.temporaryPasswordIterations = PASSWORD_ITERATIONS;
  account.passwordChangeRequired = true;
  account.temporaryPasswordIssuedAt = new Date().toISOString();
  writeAccounts(accounts, storage);
  return { temporaryPassword, user: publicUser(account) };
}

export async function changePassword({ userId, password, confirmPassword }, storage = globalThis.localStorage) {
  validatePassword(password, confirmPassword);
  const accounts = readAccounts(storage);
  const index = accounts.findIndex((account) => account.id === userId);
  if (index < 0) throw new AuthError('account_not_found', 'Không tìm thấy tài khoản trên trình duyệt này.');
  const salt = randomHex(16);
  const account = accounts[index];
  account.salt = salt;
  account.passwordHash = await derivePasswordHash(password, salt);
  account.iterations = PASSWORD_ITERATIONS;
  account.passwordChangeRequired = false;
  delete account.temporaryPasswordHash; delete account.temporaryPasswordSalt; delete account.temporaryPasswordIterations; delete account.temporaryPasswordIssuedAt;
  account.passwordUpdatedAt = new Date().toISOString();
  writeAccounts(accounts, storage);
  return publicUser(account);
}

export function addPhoneToAccount(userId, phone, storage = globalThis.localStorage) {
  const normalizedPhone = validatePhone(phone);
  const accounts = readAccounts(storage);
  const index = accounts.findIndex((account) => account.id === userId);
  if (index < 0) throw new AuthError('account_not_found', 'Không tìm thấy tài khoản trên trình duyệt này.');
  if (accounts.some((account, i) => i !== index && account.phone && normalizePhone(account.phone) === normalizedPhone)) throw new AuthError('phone_exists', 'Số điện thoại này đã đăng ký với tài khoản khác.');
  accounts[index].phone = normalizedPhone;
  writeAccounts(accounts, storage);
  return publicUser(accounts[index]);
}

export function startSession(user, sessions = globalThis.sessionStorage) { sessions.setItem(SESSION_KEY, user.id); }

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
