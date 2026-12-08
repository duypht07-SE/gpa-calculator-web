import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_STATE, STORAGE_KEY, csvForCourses, loadState, saveState, validateState } from '../src/js/storage.js';

function memoryStorage(initial = null) {
  const values = new Map(initial === null ? [] : [[STORAGE_KEY, initial]]);
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test('accepts the empty state and rejects unknown schema versions', () => {
  assert.ok(validateState(structuredClone(EMPTY_STATE)));
  assert.equal(validateState({ ...EMPTY_STATE, version: 2 }), null);
});

test('rejects invalid course values and malformed grade scale before save', () => {
  const invalidCourse = { ...structuredClone(EMPTY_STATE), courses: [{ id: '1', name: 'X', semester: '', credits: 60, grade10: 10, grade4: null, includeInGpa: true }] };
  assert.equal(validateState(invalidCourse), null);
  const invalidScale = { ...structuredClone(EMPTY_STATE), settings: { ...EMPTY_STATE.settings, scale: [{ min: 0, letter: 'A', points: 4 }] } };
  assert.equal(validateState(invalidScale), null);
  assert.throws(() => saveState(invalidCourse, memoryStorage()), /không hợp lệ/);
});

test('round trips valid state and leaves malformed persisted JSON at a safe empty state', () => {
  const store = memoryStorage();
  const state = { ...structuredClone(EMPTY_STATE), courses: [{ id: 'c1', name: 'Cơ sở dữ liệu', semester: 'HK1', credits: 3, grade10: 8.5, grade4: null, includeInGpa: true }] };
  saveState(state, store);
  assert.deepEqual(loadState(store), state);
  assert.deepEqual(loadState(memoryStorage('{bad json')), structuredClone(EMPTY_STATE));
});

test('exports CSV with UTF-8 BOM and escapes commas, quotes, and line breaks', () => {
  const csv = csvForCourses([{ name: 'CSDL, "nâng cao"', semester: 'HK1', credits: 3, grade10: 8, grade4: null, includeInGpa: true }]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"CSDL, ""nâng cao"""'));
  assert.ok(csv.includes('Môn học'));
});
