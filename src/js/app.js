import { DEFAULT_SCALE, coursePoints, requiredFutureGpa, summarize, summarizeBySemester, weightedComponentGrade } from './calculator.js';
import { STORAGE_KEY, csvForCourses, loadState, saveState, storageKeyForUser, validateState } from './storage.js';

const $ = (selector) => document.querySelector(selector);
let toastTimer;

function migrateAccountDataToPersonalStorage() {
  try {
    const personalState = validateState(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
    if (personalState) return;
    let sourceKey = null;
    try {
      const previousSessionId = sessionStorage.getItem('gpa-calculator.session.v1');
      if (previousSessionId) sourceKey = storageKeyForUser(previousSessionId);
    } catch { /* A missing legacy session is fine; anonymous data or a single saved profile can still migrate. */ }
    if (sourceKey && localStorage.getItem(sourceKey) === null) sourceKey = null;
    if (!sourceKey) {
      const candidates = [];
      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (!key?.startsWith(`${STORAGE_KEY}.`)) continue;
        try { if (validateState(JSON.parse(localStorage.getItem(key) || 'null'))) candidates.push(key); }
        catch { /* Ignore malformed legacy records without deleting them. */ }
      }
      if (candidates.length === 1) sourceKey = candidates[0];
      else if (candidates.length > 1) {
        try {
          const oldAccounts = JSON.parse(localStorage.getItem('gpa-calculator.accounts.v1') || '[]');
          const newestFirst = Array.isArray(oldAccounts) ? [...oldAccounts].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))) : [];
          sourceKey = newestFirst.map((account) => `${STORAGE_KEY}.${encodeURIComponent(account.id)}`).find((key) => candidates.includes(key)) || candidates.at(-1);
        } catch { sourceKey = candidates.at(-1); }
      }
    }
    if (!sourceKey) return;
    const existing = validateState(JSON.parse(localStorage.getItem(sourceKey) || 'null'));
    if (existing) saveState(existing, localStorage, STORAGE_KEY);
  } catch { /* Keep the old account data intact if it cannot be migrated. */ }
}

migrateAccountDataToPersonalStorage();
let state = loadState(localStorage, STORAGE_KEY);

function announce(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function persist() {
  try {
    saveState(state, localStorage, STORAGE_KEY);
    $('#save-status').textContent = 'Đã lưu';
    $('#save-status').parentElement.classList.remove('has-error');
  } catch {
    $('#save-status').textContent = 'Lỗi lưu';
    $('#save-status').parentElement.classList.add('has-error');
    announce('Trình duyệt không lưu được dữ liệu. Hãy tải bản sao lưu.');
  }
  render();
}

function gradeLabel(course) {
  const points = coursePoints(course, state.settings.scale || DEFAULT_SCALE);
  if (points === null) return '—';
  return [...(state.settings.scale || DEFAULT_SCALE)].sort((a, b) => b.points - a.points).find((entry) => points >= entry.points)?.letter || 'F';
}

function normalizeCourseSearch(value) {
  return String(value || '').trim().toLocaleLowerCase('vi').replaceAll('đ', 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll(',', '.').replace(/\s+/g, ' ');
}

function courseHasGrade(course) {
  return course.grade10 !== null || course.grade4 !== null;
}

function renderSemesterFilter() {
  const filter = $('#course-semester-filter');
  const selected = filter.value;
  const semesters = [...new Set(state.courses.map((course) => course.semester.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  filter.replaceChildren(new Option('Tất cả học kỳ', ''));
  if (state.courses.some((course) => !course.semester.trim())) filter.add(new Option('Chưa phân kỳ', '__unassigned__'));
  for (const semester of semesters) filter.add(new Option(semester, semester));
  filter.value = semesters.includes(selected) || selected === '__unassigned__' ? selected : '';
}

function renderCourses() {
  const body = $('#course-list');
  body.replaceChildren();
  renderSemesterFilter();
  const query = normalizeCourseSearch($('#course-search').value);
  const semesterFilter = $('#course-semester-filter').value;
  const gpaFilter = $('#course-gpa-filter').value;
  const gradeFilter = $('#course-grade-filter').value;
  const sorted = [...state.courses]
    .sort((a, b) => a.semester.localeCompare(b.semester, 'vi') || a.name.localeCompare(b.name, 'vi'))
    .filter((course) => {
      const hasGrade = courseHasGrade(course);
      const searchable = [course.name, course.semester || 'Chưa phân kỳ', course.credits, course.grade10, course.grade4,
        course.grade4 === null ? '' : course.grade4.toFixed(2), gradeLabel(course)].join(' ');
      const matchesQuery = !query || normalizeCourseSearch(searchable).includes(query);
      const matchesSemester = !semesterFilter || (semesterFilter === '__unassigned__' ? !course.semester.trim() : course.semester === semesterFilter);
      const matchesGpa = !gpaFilter || (gpaFilter === 'counted' ? course.includeInGpa && hasGrade
        : gpaFilter === 'included-ungraded' ? course.includeInGpa && !hasGrade
          : !course.includeInGpa);
      const matchesGrade = !gradeFilter || (gradeFilter === 'graded' ? hasGrade : !hasGrade);
      return matchesQuery && matchesSemester && matchesGpa && matchesGrade;
    });
  for (const course of sorted) {
    const row = document.createElement('tr');
    const name = document.createElement('td');
    name.dataset.label = 'Môn học';
    const nameText = document.createElement('span');
    nameText.className = 'course-name'; nameText.textContent = course.name;
    name.append(nameText);
    const semester = document.createElement('td'); semester.dataset.label = 'Học kỳ'; semester.textContent = course.semester || 'Chưa phân kỳ';
    const credits = document.createElement('td'); credits.dataset.label = 'Tín chỉ'; credits.textContent = String(course.credits);
    const grade = document.createElement('td'); grade.dataset.label = 'Điểm chữ';
    const badge = document.createElement('span'); badge.className = `course-grade${gradeLabel(course) === 'F' ? ' grade-f' : ''}`; badge.textContent = gradeLabel(course);
    grade.append(badge);
    const actions = document.createElement('td'); actions.dataset.label = 'Thao tác';
    const buttons = document.createElement('div'); buttons.className = 'row-actions';
    for (const [label, action] of [['Sửa môn', () => openCourse(course)], ['Xóa môn', () => deleteCourse(course.id)]]) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = label === 'Sửa môn' ? 'Sửa' : 'Xóa'; button.title = label; button.setAttribute('aria-label', label); button.addEventListener('click', action); buttons.append(button);
    }
    actions.append(buttons); row.append(name, semester, credits, grade, actions); body.append(row);
  }
  const noCourses = state.courses.length === 0;
  const noMatches = !noCourses && sorted.length === 0;
  const hasFilters = Boolean(query || semesterFilter || gpaFilter || gradeFilter);
  $('#empty-courses').hidden = !noCourses && !noMatches;
  $('#empty-courses strong').textContent = noMatches ? 'Không tìm thấy môn học phù hợp' : 'Chưa có môn học nào';
  $('#empty-courses p').textContent = noMatches ? 'Thử đổi từ khóa hoặc chọn bộ lọc khác.' : 'Thêm môn đầu tiên để bắt đầu theo dõi GPA.';
  $('#empty-add').hidden = noMatches;
  $('#course-search-count').textContent = hasFilters ? `${sorted.length}/${state.courses.length} môn` : `${state.courses.length} môn`;
  $('#clear-course-search').hidden = !query;
  $('#reset-course-filters').hidden = !hasFilters;
}

$('#course-search').addEventListener('input', renderCourses);
$('#clear-course-search').addEventListener('click', () => {
  $('#course-search').value = '';
  renderCourses();
  $('#course-search').focus();
});
document.querySelectorAll('#course-semester-filter, #course-gpa-filter, #course-grade-filter').forEach((filter) => filter.addEventListener('change', renderCourses));
$('#reset-course-filters').addEventListener('click', () => {
  $('#course-search').value = '';
  $('#course-semester-filter').value = '';
  $('#course-gpa-filter').value = '';
  $('#course-grade-filter').value = '';
  renderCourses();
});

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
  const hasCourses = state.courses.length > 0;
  $('#welcome-card').hidden = hasCourses;
  $('#dashboard-actions').hidden = !hasCourses;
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
  courseFormMessage.hidden = true;
  courseFormMessage.textContent = '';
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

const courseFormMessage = document.createElement('p');
courseFormMessage.className = 'form-message';
courseFormMessage.setAttribute('role', 'status');
courseFormMessage.setAttribute('aria-live', 'polite');
courseFormMessage.hidden = true;
$('.check-label').before(courseFormMessage);
$('#course-form').addEventListener('input', () => { courseFormMessage.hidden = true; });

function deleteCourse(id) {
  if (!window.confirm('Xóa môn học này khỏi bảng điểm?')) return;
  state.courses = state.courses.filter((course) => course.id !== id);
  persist(); announce('Đã xóa môn học.');
}

$('#open-course').addEventListener('click', () => openCourse());
$('#empty-add').addEventListener('click', () => openCourse());
$('#welcome-add-course').addEventListener('click', () => openCourse());
$('#dashboard-add-course').addEventListener('click', () => openCourse());
$('#close-dialog').addEventListener('click', () => $('#course-dialog').close());
$('#cancel-course').addEventListener('click', () => $('#course-dialog').close());
$('#course-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = $('#course-name').value.trim();
  const credits = Number($('#course-credits').value);
  const raw10 = $('#course-grade').value.trim(); const raw4 = $('#course-grade4').value.trim();
  let error = '';
  if (!name) error = 'Nhập tên môn học để tiếp tục.';
  else if (!Number.isFinite(credits) || credits <= 0 || credits > 50) error = 'Số tín chỉ cần lớn hơn 0 và không quá 50.';
  else if (raw10 && raw4) error = 'Chọn nhập điểm hệ 10 hoặc điểm hệ 4, không nhập cả hai.';
  else if (raw10 && (Number(raw10) < 0 || Number(raw10) > 10)) error = 'Điểm hệ 10 cần nằm trong khoảng 0 đến 10.';
  else if (raw4 && (Number(raw4) < 0 || Number(raw4) > 4)) error = 'Điểm hệ 4 cần nằm trong khoảng 0 đến 4.';
  if (error) {
    courseFormMessage.textContent = error;
    courseFormMessage.hidden = false;
    announce(error);
    return;
  }
  const id = $('#course-id').value || crypto.randomUUID();
  const course = { id, name, semester: $('#course-semester').value.trim(), credits,
    grade10: raw10 ? Number(raw10) : null, grade4: raw4 ? Number(raw4) : null,
    includeInGpa: $('#course-included').checked };
  const index = state.courses.findIndex((item) => item.id === id);
  if (index < 0) state.courses.push(course); else state.courses[index] = course;
  courseFormMessage.hidden = true;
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
  const rows = [...document.querySelectorAll('.component-row')];
  if (rows.some((row) => row.querySelector('[data-component-weight]').value === '' || row.querySelector('[data-component-grade]').value === '')) {
    $('#component-result').dataset.state = 'error';
    $('#component-result').textContent = 'Hãy nhập trọng số và điểm cho từng đầu điểm.'; return;
  }
  const components = rows.map((row) => ({ weight: Number(row.querySelector('[data-component-weight]').value), grade: Number(row.querySelector('[data-component-grade]').value) }));
  const result = weightedComponentGrade(components);
  if (result.status === 'ok') {
    $('#component-result').dataset.state = 'success';
    $('#component-result').textContent = `Điểm tổng kết dự kiến: ${result.grade.toFixed(2)} / 10`;
  } else {
    $('#component-result').dataset.state = 'error';
    $('#component-result').textContent = `Tổng trọng số đang là ${result.weight}%. Hãy điều chỉnh để đủ 100%.`;
  }
});

function updateComponentSummary() {
  const rows = [...document.querySelectorAll('.component-row')];
  const total = rows.reduce((sum, row) => sum + (Number(row.querySelector('[data-component-weight]').value) || 0), 0);
  const summary = $('.component-weight-summary');
  summary.classList.toggle('is-valid', total === 100);
  summary.classList.toggle('is-invalid', total !== 100);
  $('#component-weight-total').textContent = `${total}%`;
  $('#component-weight-meter-fill').style.width = `${Math.max(0, Math.min(total, 100))}%`;
  const onlyRow = rows.length <= 1;
  rows.forEach((row) => { row.querySelector('.remove-component').disabled = onlyRow; });
}

function updateComponentIndexes() {
  [...document.querySelectorAll('.component-row')].forEach((row, index) => {
    row.querySelector('.component-index').textContent = String(index + 1).padStart(2, '0');
    const name = row.querySelector('[data-component-name]').value.trim();
    row.querySelector('.remove-component').setAttribute('aria-label', `Xóa đầu điểm ${name || index + 1}`);
  });
}

$('#component-rows').addEventListener('input', (event) => {
  if (event.target.matches('[data-component-weight]')) updateComponentSummary();
  if (event.target.matches('[data-component-name]')) updateComponentIndexes();
  $('#component-result').removeAttribute('data-state');
  $('#component-result').textContent = 'Thông tin đã thay đổi. Tính lại để xem kết quả.';
});

$('#add-component').addEventListener('click', () => {
  const row = document.createElement('div'); row.className = 'component-row';
  const nameWrap = document.createElement('div'); nameWrap.className = 'component-name';
  const index = document.createElement('span'); index.className = 'component-index';
  const name = document.createElement('input'); name.type = 'text'; name.dataset.componentName = ''; name.setAttribute('aria-label', 'Tên thành phần'); name.placeholder = 'Tên đầu điểm'; name.maxLength = 50;
  nameWrap.append(index, name);
  const createNumberField = (labelText, dataKey, suffix, max, step) => {
    const label = document.createElement('label'); label.className = 'component-field';
    const title = document.createElement('span'); title.textContent = labelText;
    const unit = document.createElement('span'); unit.className = 'component-input-unit';
    const input = document.createElement('input'); input.type = 'number'; input.min = '0'; input.max = String(max); input.step = String(step); input.dataset[dataKey] = ''; input.setAttribute('aria-label', labelText);
    const suffixText = document.createElement('i'); suffixText.textContent = suffix;
    unit.append(input, suffixText); label.append(title, unit); return label;
  };
  const weight = createNumberField('Trọng số', 'componentWeight', '%', 100, 1);
  const grade = createNumberField('Điểm thành phần', 'componentGrade', '/10', 10, 0.1);
  const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'remove-component'; remove.setAttribute('aria-label', 'Xóa đầu điểm'); remove.title = 'Xóa đầu điểm'; remove.textContent = '×';
  row.append(nameWrap, weight, grade, remove); $('#component-rows').append(row);
  updateComponentIndexes(); updateComponentSummary();
  $('#component-result').removeAttribute('data-state'); $('#component-result').textContent = 'Thông tin đã thay đổi. Tính lại để xem kết quả.';
  name.focus();
});
$('#component-rows').addEventListener('click', (event) => {
  if (event.target.closest('.remove-component')) {
    const rows = document.querySelectorAll('.component-row');
    if (rows.length > 1) {
      event.target.closest('.component-row').remove(); updateComponentIndexes(); updateComponentSummary();
      $('#component-result').removeAttribute('data-state'); $('#component-result').textContent = 'Thông tin đã thay đổi. Tính lại để xem kết quả.';
    }
  }
});
updateComponentIndexes(); updateComponentSummary();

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
  document.querySelectorAll('.tabs [data-t]').forEach((button) => {
    const isSelected = button.dataset.t === selected;
    button.setAttribute('aria-selected', String(isSelected));
    button.tabIndex = isSelected ? 0 : -1;
  });
  if (updateAddress) history.replaceState(null, '', `#${selected}`);
}
const tabButtons = [...document.querySelectorAll('.tabs [data-t]')];
tabButtons.forEach((button) => button.addEventListener('click', () => {
  showTab(button.dataset.t, true);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}));
tabButtons.forEach((button, index) => button.addEventListener('keydown', (event) => {
  const next = event.key === 'ArrowRight' ? (index + 1) % tabButtons.length
    : event.key === 'ArrowLeft' ? (index - 1 + tabButtons.length) % tabButtons.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? tabButtons.length - 1 : -1;
  if (next < 0) return;
  event.preventDefault();
  tabButtons[next].focus();
  tabButtons[next].click();
}));
document.querySelectorAll('[data-go-tab]').forEach((button) => button.addEventListener('click', () => {
  showTab(button.dataset.goTab, true);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}));
window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));

render();
showTab(location.hash.slice(1));
