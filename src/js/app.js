import { DEFAULT_SCALE, coursePoints, requiredFutureGpa, summarize, summarizeBySemester, weightedComponentGrade } from './calculator.js';
import { EMPTY_STATE, csvForCourses, loadState, migrateLegacyState, saveState, validateState } from './storage.js';
import { AuthError, addPhoneToAccount, authenticate, changePassword, currentSession, dataKeyForUser, endSession, issueTemporaryPassword, registerAccount, startSession } from './auth.js';

const $ = (selector) => document.querySelector(selector);
let currentUser = currentSession();
let state = currentUser ? loadState(localStorage, dataKeyForUser(currentUser)) : structuredClone(EMPTY_STATE);
let toastTimer;

function announce(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function showAuthPanel(panel) {
  $('#auth-message').textContent = '';
  clearPasswords();
  for (const id of ['login-form', 'register-form', 'reset-form', 'temporary-password-panel', 'change-password-form', 'phone-migration-form']) {
    document.getElementById(id).hidden = id !== `${panel}-form` && id !== panel;
  }
  document.querySelector('.auth-switch').hidden = !['login', 'register'].includes(panel);
  document.querySelectorAll('[data-auth-panel="login"], [data-auth-panel="register"]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.authPanel === panel));
  });
}

function clearPasswords() {
  document.querySelectorAll('.password-field input').forEach((input) => { input.value = ''; input.type = 'password'; });
  document.querySelectorAll('.password-toggle').forEach((button) => {
    button.classList.remove('is-visible'); button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', 'Hiện mật khẩu'); button.title = 'Hiện mật khẩu';
  });
}

function showTemporaryPassword(password) {
  $('#temporary-password').textContent = password;
  $('#login-form').hidden = true; $('#register-form').hidden = true; $('#reset-form').hidden = true;
  $('#temporary-password-panel').hidden = false; $('#change-password-form').hidden = true; $('#phone-migration-form').hidden = true;
  document.querySelector('.auth-switch').hidden = true;
  $('#auth-message').textContent = '';
  clearPasswords();
}

function activateUser(user) {
  currentUser = user;
  clearPasswords();
  $('#temporary-password').textContent = '';
  if (!user.phone) {
    $('#auth-view').hidden = false; $('#app-view').hidden = true;
    $('#login-form').hidden = true; $('#register-form').hidden = true; $('#reset-form').hidden = true;
    $('#temporary-password-panel').hidden = true; $('#change-password-form').hidden = true; $('#phone-migration-form').hidden = false;
    document.querySelector('.auth-switch').hidden = true;
    return;
  }
  if (user.mustChangePassword) {
    $('#auth-view').hidden = false; $('#app-view').hidden = true;
    $('#login-form').hidden = true; $('#register-form').hidden = true; $('#reset-form').hidden = true;
    $('#temporary-password-panel').hidden = true; $('#change-password-form').hidden = false; $('#phone-migration-form').hidden = true;
    document.querySelector('.auth-switch').hidden = true;
    return;
  }
  state = loadState(localStorage, dataKeyForUser(user));
  $('#account-label').textContent = user.name;
  $('#auth-view').hidden = true;
  $('#app-view').hidden = false;
  document.querySelector('.auth-switch').hidden = false;
  render();
  showTab(location.hash.slice(1));
}

function clearFormErrors(form) {
  form.querySelectorAll('[data-auth-error]').forEach((element) => { element.textContent = ''; });
  form.querySelectorAll('[aria-invalid="true"]').forEach((element) => element.removeAttribute('aria-invalid'));
}

function setFieldError(form, fieldId, message) {
  const input = document.getElementById(fieldId);
  const output = form.querySelector(`[data-auth-error="${fieldId}"]`);
  if (input) input.setAttribute('aria-invalid', 'true');
  if (output) output.textContent = message;
  if (input && form.querySelectorAll('[aria-invalid="true"]').length === 1) input.focus();
}

function passwordPolicyMessage(password) {
  const missing = [];
  if (!/\p{L}/u.test(password)) missing.push('ít nhất 1 chữ cái');
  if (!/[0-9]/.test(password)) missing.push('ít nhất 1 chữ số');
  if (!/[~!@#$%^&*()_+]/.test(password)) missing.push('ít nhất 1 ký tự đặc biệt trong ~!@#$%^&*()_+');
  return `Mật khẩu chưa đạt yêu cầu: cần ${missing.join(', ')}.`;
}

function reportAuthError(formId, error) {
  const form = document.getElementById(formId);
  if (error instanceof AuthError) {
    const code = error.code;
    if (formId === 'login-form' && code === 'invalid_login') {
      setFieldError(form, 'login-email', 'Email hoặc mật khẩu chưa đúng.');
      setFieldError(form, 'login-password', 'Email hoặc mật khẩu chưa đúng.'); return;
    }
    const phoneField = ({ 'register-form': 'register-phone', 'reset-form': 'reset-phone', 'phone-migration-form': 'legacy-phone' })[formId];
    if (code === 'invalid_name') { setFieldError(form, 'register-name', error.message); return; }
    if (code === 'invalid_email') { setFieldError(form, formId === 'register-form' ? 'register-email' : 'reset-email', error.message); return; }
    if (code === 'invalid_phone') { setFieldError(form, phoneField || 'legacy-phone', error.message); return; }
    if (code === 'email_exists') { setFieldError(form, 'register-email', error.message); return; }
    if (code === 'phone_exists') { setFieldError(form, phoneField || 'legacy-phone', error.message); return; }
    if (code === 'account_details_mismatch') {
      setFieldError(form, 'reset-email', 'Email hoặc số điện thoại chưa khớp với thông tin đã đăng ký.');
      setFieldError(form, 'reset-phone', 'Email hoặc số điện thoại chưa khớp với thông tin đã đăng ký.'); return;
    }
    if (code === 'weak_password' || code === 'password_policy') {
      const field = formId === 'register-form' ? 'register-password' : 'change-password';
      const value = document.getElementById(field).value;
      setFieldError(form, field, code === 'weak_password'
        ? (value.length > 128 ? 'Mật khẩu tối đa 128 ký tự.' : 'Mật khẩu cần ít nhất 8 ký tự.')
        : passwordPolicyMessage(value)); return;
    }
    if (code === 'password_mismatch') {
      setFieldError(form, formId === 'register-form' ? 'register-confirm' : 'change-confirm', 'Mật khẩu xác nhận không khớp.'); return;
    }
    $('#auth-message').textContent = error.message;
    return;
  }
  $('#auth-message').textContent = 'Không thể hoàn tất thao tác. Hãy thử lại trong HTTPS hoặc localhost.';
}

document.querySelectorAll('[data-auth-panel]').forEach((button) => button.addEventListener('click', () => showAuthPanel(button.dataset.authPanel)));
document.querySelectorAll('.password-toggle').forEach((button) => button.addEventListener('click', () => {
  const input = document.getElementById(button.dataset.passwordTarget);
  const reveal = input.type === 'password';
  input.type = reveal ? 'text' : 'password';
  button.classList.toggle('is-visible', reveal);
  button.setAttribute('aria-pressed', String(reveal));
  button.setAttribute('aria-label', reveal ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
  button.title = reveal ? 'Ẩn mật khẩu' : 'Hiện mật khẩu';
}));

for (const formId of ['login-form', 'register-form', 'reset-form', 'change-password-form', 'phone-migration-form']) {
  const form = document.getElementById(formId);
  form.addEventListener('input', (event) => {
    if (!(event.target instanceof HTMLInputElement)) return;
    event.target.removeAttribute('aria-invalid');
    const output = form.querySelector(`[data-auth-error="${event.target.id}"]`);
    if (output) output.textContent = '';
  });
  form.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing || !(event.target instanceof HTMLInputElement)) return;
    const fields = [...form.querySelectorAll('input:not([type="hidden"]):not([disabled])')];
    const next = fields[fields.indexOf(event.target) + 1];
    if (next) {
      event.preventDefault();
      next.focus();
    }
  });
}

$('#login-form').addEventListener('submit', async (event) => {
  event.preventDefault(); $('#auth-message').textContent = ''; clearFormErrors(event.currentTarget); const submit = event.submitter; if (submit) submit.disabled = true;
  try {
    const user = await authenticate({ email: $('#login-email').value, password: $('#login-password').value });
    startSession(user); activateUser(user);
  } catch (error) { reportAuthError('login-form', error); }
  finally { if (submit) submit.disabled = false; }
});

$('#register-form').addEventListener('submit', async (event) => {
  event.preventDefault(); $('#auth-message').textContent = ''; clearFormErrors(event.currentTarget); const submit = event.submitter; if (submit) submit.disabled = true;
  try {
    const result = await registerAccount({ name: $('#register-name').value, email: $('#register-email').value, phone: $('#register-phone').value,
      password: $('#register-password').value, confirmPassword: $('#register-confirm').value });
    migrateLegacyState(result.user.id);
    startSession(result.user); activateUser(result.user);
  } catch (error) { reportAuthError('register-form', error); }
  finally { if (submit) submit.disabled = false; }
});

$('#reset-form').addEventListener('submit', async (event) => {
  event.preventDefault(); $('#auth-message').textContent = ''; clearFormErrors(event.currentTarget); const submit = event.submitter; if (submit) submit.disabled = true;
  try {
    const result = await issueTemporaryPassword({ email: $('#reset-email').value, phone: $('#reset-phone').value });
    lastTemporaryEmail = result.user.email;
    $('#reset-form').reset(); showTemporaryPassword(result.temporaryPassword);
  } catch (error) { reportAuthError('reset-form', error); }
  finally { if (submit) submit.disabled = false; }
});

let lastTemporaryEmail = '';
$('#copy-temporary-password').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#temporary-password').textContent); $('#auth-message').textContent = 'Đã sao chép mật khẩu tạm.'; }
  catch { $('#auth-message').textContent = 'Không sao chép tự động được; hãy chọn và chép mật khẩu tạm thủ công.'; }
});
$('#temporary-password-to-login').addEventListener('click', () => {
  showAuthPanel('login'); $('#login-email').value = lastTemporaryEmail;
  $('#auth-message').textContent = 'Nhập mật khẩu tạm vừa cấp. Sau khi đăng nhập, bạn sẽ đặt mật khẩu mới.';
  $('#login-password').focus();
});

$('#change-password-form').addEventListener('submit', async (event) => {
  event.preventDefault(); $('#auth-message').textContent = ''; clearFormErrors(event.currentTarget); const submit = event.submitter; if (submit) submit.disabled = true;
  try {
    const user = await changePassword({ userId: currentUser.id, password: $('#change-password').value, confirmPassword: $('#change-confirm').value });
    startSession(user); activateUser(user);
  } catch (error) { reportAuthError('change-password-form', error); }
  finally { if (submit) submit.disabled = false; }
});

$('#phone-migration-form').addEventListener('submit', (event) => {
  event.preventDefault(); $('#auth-message').textContent = ''; clearFormErrors(event.currentTarget);
  try {
    const user = addPhoneToAccount(currentUser.id, $('#legacy-phone').value);
    startSession(user); activateUser(user);
  } catch (error) { reportAuthError('phone-migration-form', error); }
});

$('#logout').addEventListener('click', () => {
  endSession(); currentUser = null; state = structuredClone(EMPTY_STATE);
  $('#app-view').hidden = true; $('#auth-view').hidden = false; $('#login-form').reset();
  document.querySelector('.auth-switch').hidden = false; showAuthPanel('login');
});

function persist() {
  try {
    if (!currentUser) throw new Error('not_authenticated');
    saveState(state, localStorage, dataKeyForUser(currentUser));
    $('#save-status').textContent = 'Đã lưu trên thiết bị này';
  } catch {
    $('#save-status').textContent = 'Không thể lưu dữ liệu';
    announce('Trình duyệt không lưu được dữ liệu. Hãy tải bản sao lưu.');
  }
  render();
}

function gradeLabel(course) {
  const points = coursePoints(course, state.settings.scale || DEFAULT_SCALE);
  if (points === null) return '—';
  return [...(state.settings.scale || DEFAULT_SCALE)].sort((a, b) => b.points - a.points).find((entry) => points >= entry.points)?.letter || 'F';
}

function renderCourses() {
  const body = $('#course-list');
  body.replaceChildren();
  const sorted = [...state.courses].sort((a, b) => a.semester.localeCompare(b.semester, 'vi') || a.name.localeCompare(b.name, 'vi'));
  for (const course of sorted) {
    const row = document.createElement('tr');
    const name = document.createElement('td');
    const nameText = document.createElement('span');
    nameText.className = 'course-name'; nameText.textContent = course.name;
    name.append(nameText);
    const semester = document.createElement('td'); semester.textContent = course.semester || 'Chưa phân kỳ';
    const credits = document.createElement('td'); credits.textContent = String(course.credits);
    const grade = document.createElement('td');
    const badge = document.createElement('span'); badge.className = `course-grade${gradeLabel(course) === 'F' ? ' grade-f' : ''}`; badge.textContent = gradeLabel(course);
    grade.append(badge);
    const actions = document.createElement('td');
    const buttons = document.createElement('div'); buttons.className = 'row-actions';
    for (const [label, action] of [['Sửa môn', () => openCourse(course)], ['Xóa môn', () => deleteCourse(course.id)]]) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = label === 'Sửa môn' ? '✎' : '×'; button.setAttribute('aria-label', label); button.addEventListener('click', action); buttons.append(button);
    }
    actions.append(buttons); row.append(name, semester, credits, grade, actions); body.append(row);
  }
  $('#empty-courses').hidden = sorted.length > 0;
}

function renderSemesters() {
  const host = $('#semester-list'); host.replaceChildren();
  const semesters = summarizeBySemester(state.courses, state.settings.scale || DEFAULT_SCALE).filter((x) => x.gpa !== null);
  if (!semesters.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'GPA theo học kỳ sẽ hiện ở đây.'; host.append(p); return; }
  for (const item of semesters) {
    const row = document.createElement('div'); row.className = 'semester-row';
    const name = document.createElement('span'); name.className = 'semester-name'; name.textContent = item.semester;
    const track = document.createElement('span'); track.className = 'semester-bar';
    const bar = document.createElement('span'); bar.style.width = `${Math.max(0, Math.min(100, item.gpa / 4 * 100))}%`; track.append(bar);
    const value = document.createElement('span'); value.className = 'semester-gpa'; value.textContent = item.gpa.toFixed(2);
    row.append(name, track, value); host.append(row);
  }
}

function renderGoal() {
  const result = $('#goal-result');
  const current = summarize(state.courses, state.settings.scale || DEFAULT_SCALE);
  if (state.goal.targetGpa === null || state.goal.totalCredits === null) { result.textContent = 'Nhập mục tiêu để bắt đầu lập kế hoạch.'; return; }
  const goal = requiredFutureGpa(current.gpa ?? 0, current.gradedCredits, state.goal.targetGpa, state.goal.totalCredits);
  if (goal.status === 'invalid') result.textContent = 'Tổng tín chỉ chương trình cần lớn hơn hoặc bằng số tín chỉ đã tính GPA.';
  else if (goal.status === 'achieved') result.textContent = 'Bạn đã đạt mục tiêu GPA này. Tiếp tục giữ nhịp nhé!';
  else if (goal.status === 'complete-below-target') result.textContent = `Đã đủ tín chỉ trong kế hoạch, GPA hiện tại ${current.gpa.toFixed(2)} chưa đạt mục tiêu ${state.goal.targetGpa.toFixed(2)}.`;
  else if (goal.status === 'unreachable') result.textContent = `Mục tiêu chưa khả thi: cần GPA ${goal.requiredGpa.toFixed(2)} cho ${goal.remainingCredits} tín chỉ còn lại (tối đa 4.00).`;
  else result.textContent = `Cần trung bình ${goal.requiredGpa.toFixed(2)} / 4.00 cho ${goal.remainingCredits} tín chỉ còn lại.`;
}

function render() {
  const stats = summarize(state.courses, state.settings.scale || DEFAULT_SCALE);
  $('#overall-gpa').textContent = stats.gpa === null ? '—' : stats.gpa.toFixed(2);
  $('#earned-credits').textContent = Number.isInteger(stats.earnedCredits) ? String(stats.earnedCredits) : stats.earnedCredits.toFixed(1);
  $('#course-count').textContent = String(stats.gradedCourses);
  const total = Number(state.goal.totalCredits) || 0;
  $('#credit-context').textContent = total ? `${stats.gradedCredits} tín chỉ có điểm · mục tiêu ${total} TC` : `${stats.gradedCredits} tín chỉ có điểm`;
  $('#credit-progress').style.width = total ? `${Math.min(100, stats.earnedCredits / total * 100)}%` : '0%';
  $('#target-gpa').value = state.goal.targetGpa ?? '';
  $('#total-credits').value = state.goal.totalCredits ?? '';
  document.documentElement.dataset.theme = state.settings.theme;
  renderScaleFields();
  renderCourses(); renderSemesters(); renderGoal();
}

function renderScaleFields() {
  const scale = state.settings.scale || DEFAULT_SCALE;
  const host = $('#scale-fields'); host.replaceChildren();
  for (const entry of scale.filter((item) => item.letter !== 'F')) {
    const label = document.createElement('label'); label.textContent = `${entry.letter} từ`;
    const input = document.createElement('input'); input.type = 'number'; input.min = '0'; input.max = '10'; input.step = '0.1'; input.required = true;
    input.value = String(entry.min); input.dataset.letter = entry.letter;
    label.append(input); host.append(label);
  }
}

function openCourse(course = null) {
  $('#course-form').reset();
  $('#course-id').value = course?.id || '';
  $('#dialog-title').textContent = course ? 'Chỉnh sửa môn học' : 'Thêm môn học';
  $('#course-name').value = course?.name || '';
  $('#course-semester').value = course?.semester || '';
  $('#course-credits').value = course?.credits ?? '';
  $('#course-grade').value = course?.grade10 ?? '';
  $('#course-grade4').value = course?.grade4 ?? '';
  $('#course-included').checked = course?.includeInGpa ?? true;
  $('#course-dialog').showModal();
  $('#course-name').focus();
}

function deleteCourse(id) {
  if (!window.confirm('Xóa môn học này khỏi bảng điểm?')) return;
  state.courses = state.courses.filter((course) => course.id !== id);
  persist(); announce('Đã xóa môn học.');
}

$('#open-course').addEventListener('click', () => openCourse());
$('#empty-add').addEventListener('click', () => openCourse());
$('#close-dialog').addEventListener('click', () => $('#course-dialog').close());
$('#cancel-course').addEventListener('click', () => $('#course-dialog').close());
$('#course-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = $('#course-name').value.trim();
  const credits = Number($('#course-credits').value);
  const raw10 = $('#course-grade').value.trim(); const raw4 = $('#course-grade4').value.trim();
  if (!name || !Number.isFinite(credits) || credits <= 0 || credits > 50 || (raw10 && raw4) ||
      (raw10 && (Number(raw10) < 0 || Number(raw10) > 10)) || (raw4 && (Number(raw4) < 0 || Number(raw4) > 4))) {
    announce('Kiểm tra tên, tín chỉ và điểm. Chỉ nhập điểm hệ 10 hoặc hệ 4.'); return;
  }
  const id = $('#course-id').value || crypto.randomUUID();
  const course = { id, name, semester: $('#course-semester').value.trim(), credits,
    grade10: raw10 ? Number(raw10) : null, grade4: raw4 ? Number(raw4) : null,
    includeInGpa: $('#course-included').checked };
  const index = state.courses.findIndex((item) => item.id === id);
  if (index < 0) state.courses.push(course); else state.courses[index] = course;
  $('#course-dialog').close(); persist(); announce(index < 0 ? 'Đã thêm môn học.' : 'Đã cập nhật môn học.');
});

$('#goal-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const targetGpa = Number($('#target-gpa').value); const totalCredits = Number($('#total-credits').value);
  if (!$('#target-gpa').value || !$('#total-credits').value || targetGpa < 0 || targetGpa > 4 || totalCredits <= 0 || totalCredits > 500) { announce('Nhập GPA từ 0 đến 4 và tổng tín chỉ từ 1 đến 500.'); return; }
  state.goal = { targetGpa, totalCredits }; persist();
});

$('#component-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const components = [...document.querySelectorAll('.component-row')].map((row) => ({ weight: Number(row.children[1].value), grade: Number(row.children[2].value) }));
  if (components.some((x) => rowMissing(x, document.querySelectorAll('.component-row')))) { $('#component-result').textContent = 'Nhập điểm cho từng đầu điểm trước khi tính.'; return; }
  const result = weightedComponentGrade(components);
  $('#component-result').textContent = result.status === 'ok' ? `Điểm tổng kết dự kiến: ${result.grade.toFixed(2)} / 10` : `Tổng trọng số hiện là ${result.weight}%; cần đúng 100%.`;
});
function rowMissing(_item, rows) { return [...rows].some((row) => row.children[1].value === '' || row.children[2].value === ''); }
$('#add-component').addEventListener('click', () => {
  const row = document.createElement('div'); row.className = 'component-row';
  const name = document.createElement('input'); name.setAttribute('aria-label', 'Tên thành phần'); name.placeholder = 'Thành phần'; name.maxLength = 50;
  const weight = document.createElement('input'); weight.type = 'number'; weight.min = '0'; weight.max = '100'; weight.placeholder = '%'; weight.setAttribute('aria-label', 'Trọng số phần trăm');
  const grade = document.createElement('input'); grade.type = 'number'; grade.min = '0'; grade.max = '10'; grade.step = '0.1'; grade.placeholder = 'Điểm /10'; grade.setAttribute('aria-label', 'Điểm thành phần');
  const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'remove-component'; remove.setAttribute('aria-label', 'Xóa thành phần'); remove.textContent = '×';
  row.append(name, weight, grade, remove); $('#component-rows').append(row);
});
$('#component-rows').addEventListener('click', (event) => { if (event.target.closest('.remove-component')) { const rows = document.querySelectorAll('.component-row'); if (rows.length > 1) event.target.closest('.component-row').remove(); } });

$('#simulation-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const credits = Number($('#sim-credits').value); const futureGpa = Number($('#sim-grade').value);
  if (!$('#sim-credits').value || !$('#sim-grade').value || credits < 0 || futureGpa < 0 || futureGpa > 4) { $('#simulation-result').textContent = 'Nhập tín chỉ còn lại và GPA dự kiến từ 0 đến 4.'; return; }
  const stats = summarize(state.courses, state.settings.scale || DEFAULT_SCALE);
  const finalCredits = stats.gradedCredits + credits;
  const projected = finalCredits ? ((stats.gpa || 0) * stats.gradedCredits + futureGpa * credits) / finalCredits : null;
  $('#simulation-result').textContent = projected === null ? 'Nhập số tín chỉ lớn hơn 0 để mô phỏng.' : `GPA dự kiến: ${projected.toFixed(2)} / 4.00 sau ${credits} tín chỉ (chưa sửa bảng điểm).`;
});

$('#theme-toggle').addEventListener('click', () => { state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark'; persist(); });
$('#scale-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const fields = [...$('#scale-fields').querySelectorAll('input')];
  const values = fields.map((field) => Number(field.value));
  if (values.some((value) => !Number.isFinite(value) || value < 0 || value > 10) || values.at(-1) <= 0 || values.some((value, index) => index > 0 && value >= values[index - 1])) {
    $('#scale-result').textContent = 'Các ngưỡng phải nằm trong 0–10, giảm dần từ A đến D và ngưỡng D lớn hơn 0.'; return;
  }
  state.settings.scale = fields.map((field, index) => ({ min: values[index], letter: field.dataset.letter, points: DEFAULT_SCALE.find((entry) => entry.letter === field.dataset.letter).points }));
  state.settings.scale.push({ ...DEFAULT_SCALE.at(-1) });
  persist(); $('#scale-result').textContent = 'Đã lưu thang điểm. GPA và danh sách môn đã được cập nhật.';
});
$('#reset-scale').addEventListener('click', () => { state.settings.scale = null; persist(); $('#scale-result').textContent = 'Đã khôi phục thang điểm mặc định.'; });
function download(filename, content, type) { const url = URL.createObjectURL(new Blob([content], { type })); const link = document.createElement('a'); link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
$('#backup-json').addEventListener('click', () => { download('gpa-backup.json', JSON.stringify(state, null, 2), 'application/json'); announce('Đã tải bản sao lưu JSON.'); });
$('#export-csv').addEventListener('click', () => { download('bang-diem-gpa.csv', csvForCourses(state.courses), 'text/csv;charset=utf-8'); announce('Đã xuất bảng điểm CSV.'); });
$('#restore-json').addEventListener('change', async (event) => {
  const file = event.target.files?.[0]; event.target.value = '';
  if (!file) return;
  if (file.size > 1_000_000) { announce('File tối đa 1 MB. Dữ liệu hiện tại chưa thay đổi.'); return; }
  try {
    const imported = validateState(JSON.parse(await file.text()));
    if (!imported) throw new Error('invalid');
    if (!window.confirm(`Khôi phục ${imported.courses.length} môn học? Dữ liệu hiện tại sẽ được thay thế.`)) return;
    state = imported; persist(); announce('Đã khôi phục dữ liệu.');
  } catch { announce('File không hợp lệ. Dữ liệu hiện tại chưa thay đổi.'); }
});

const TAB_KEYS = ['tq', 'gpa', 'mon', 'mp', 'muctieu', 'cd'];
function showTab(tab, updateAddress = false) {
  const selected = TAB_KEYS.includes(tab) ? tab : 'tq';
  document.querySelectorAll('[data-tab]').forEach((panel) => { panel.hidden = panel.dataset.tab !== selected; });
  document.querySelectorAll('.tabs [data-t]').forEach((button) => { button.setAttribute('aria-selected', String(button.dataset.t === selected)); });
  if (updateAddress) history.replaceState(null, '', `#${selected}`);
}
document.querySelectorAll('.tabs [data-t]').forEach((button) => button.addEventListener('click', () => {
  showTab(button.dataset.t, true);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}));
window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));

if (currentUser) {
  activateUser(currentUser);
} else {
  $('#auth-view').hidden = false;
  $('#app-view').hidden = true;
  showAuthPanel('login');
}
