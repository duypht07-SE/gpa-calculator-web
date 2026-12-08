export const STORAGE_KEY = 'gpa-calculator.state.v1';
export const EMPTY_STATE = Object.freeze({ version: 1, courses: [], settings: { theme: 'light', scale: null }, goal: { targetGpa: null, totalCredits: null } });

export function validateState(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1 ||
      !Array.isArray(value.courses) || value.courses.length > 1000 ||
      !value.settings || typeof value.settings !== 'object' || !value.goal || typeof value.goal !== 'object') return null;
  const courses = [];
  for (const row of value.courses) {
    if (!row || typeof row !== 'object' || typeof row.id !== 'string' || typeof row.name !== 'string' ||
        row.name.length > 100 || typeof row.semester !== 'string' || row.semester.length > 40 ||
        !Number.isFinite(row.credits) || row.credits <= 0 || row.credits > 50 ||
        typeof row.includeInGpa !== 'boolean') return null;
    if (row.grade10 !== null && (!Number.isFinite(row.grade10) || row.grade10 < 0 || row.grade10 > 10)) return null;
    if (row.grade4 !== null && (!Number.isFinite(row.grade4) || row.grade4 < 0 || row.grade4 > 4)) return null;
    if (row.grade10 !== null && row.grade4 !== null) return null;
    courses.push({ id: row.id, name: row.name, semester: row.semester, credits: row.credits,
      grade10: row.grade10, grade4: row.grade4, includeInGpa: row.includeInGpa });
  }
  const targetGpa = value.goal.targetGpa;
  const totalCredits = value.goal.totalCredits;
  if (targetGpa !== null && (!Number.isFinite(targetGpa) || targetGpa < 0 || targetGpa > 4)) return null;
  if (totalCredits !== null && (!Number.isFinite(totalCredits) || totalCredits <= 0 || totalCredits > 500)) return null;
  const scale = value.settings.scale;
  if (scale !== null && (!Array.isArray(scale) || scale.length !== 8 || scale.some((r, i) => !r || !Number.isFinite(r.min) || r.min < 0 || r.min > 10 || !Number.isFinite(r.points) || r.points < 0 || r.points > 4 || r.letter !== ['A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F'][i]) || scale.some((r, i) => i > 0 && r.min >= scale[i - 1].min) || scale.at(-1).min !== 0)) return null;
  if (!['light', 'dark'].includes(value.settings.theme)) return null;
  return { version: 1, courses, settings: { theme: value.settings.theme, scale }, goal: { targetGpa, totalCredits } };
}

export function loadState(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(EMPTY_STATE);
    return validateState(JSON.parse(raw)) ?? structuredClone(EMPTY_STATE);
  } catch {
    return structuredClone(EMPTY_STATE);
  }
}

export function saveState(state, storage = globalThis.localStorage) {
  const clean = validateState(state);
  if (!clean) throw new TypeError('Dữ liệu không hợp lệ, chưa lưu thay đổi.');
  storage.setItem(STORAGE_KEY, JSON.stringify(clean));
}

export function csvForCourses(courses) {
  const quote = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const rows = [['Môn học', 'Học kỳ', 'Tín chỉ', 'Điểm hệ 10', 'Điểm hệ 4', 'Tính GPA'],
    ...courses.map((c) => [c.name, c.semester, c.credits, c.grade10 ?? '', c.grade4 ?? '', c.includeInGpa ? 'Có' : 'Không'])];
  return `\uFEFF${rows.map((row) => row.map(quote).join(',')).join('\r\n')}`;
}
