import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SCALE, grade10To4, requiredFutureGpa, summarize, summarizeBySemester, weightedComponentGrade } from '../src/js/calculator.js';

test('converts grade 10 on threshold boundaries and rejects out of range values', () => {
  assert.equal(grade10To4(8.5), 4);
  assert.equal(grade10To4(8.49), 3.5);
  assert.equal(grade10To4(4), 1);
  assert.equal(grade10To4(3.99), 0);
  assert.equal(grade10To4(-1), null);
  assert.equal(grade10To4(10.1), null);
});

test('calculates credit weighted GPA, registered credits, earned credits, and F grades', () => {
  const result = summarize([
    { credits: 3, grade4: 4, includeInGpa: true },
    { credits: 3, grade4: 0, includeInGpa: true },
    { credits: 2, grade4: null, includeInGpa: true },
    { credits: 4, grade4: 3, includeInGpa: false },
  ]);
  assert.deepEqual(result, { gpa: 2, enrolledCredits: 8, gradedCredits: 6, earnedCredits: 3, gradedCourses: 2 });
});

test('returns null GPA for empty and ungraded course lists', () => {
  assert.equal(summarize([]).gpa, null);
  assert.equal(summarize([{ credits: 3, grade10: null, grade4: null }]).gpa, null);
});

test('groups GPA by semester with the selected scale', () => {
  const scale = DEFAULT_SCALE;
  const result = summarizeBySemester([
    { semester: 'HK1', credits: 3, grade10: 8.5 },
    { semester: 'HK1', credits: 1, grade4: 2 },
    { semester: 'HK2', credits: 2, grade4: 3 },
  ], scale);
  assert.deepEqual(result.map((x) => [x.semester, x.gpa]), [['HK1', 3.5], ['HK2', 3]]);
});

test('calculates required GPA and identifies achieved, unreachable, and invalid targets', () => {
  assert.deepEqual(requiredFutureGpa(3, 30, 3.2, 120), { status: 'possible', requiredGpa: 3.2666666666666666, remainingCredits: 90 });
  assert.equal(requiredFutureGpa(4, 100, 3, 120).status, 'achieved');
  assert.equal(requiredFutureGpa(2, 90, 3.5, 100).status, 'unreachable');
  assert.equal(requiredFutureGpa(3, 120, 3.2, 120).status, 'complete-below-target');
  assert.equal(requiredFutureGpa(3, 120, 3.2, 100).status, 'invalid');
});

test('calculates component grades only when weights total 100 percent', () => {
  assert.deepEqual(weightedComponentGrade([{ weight: 40, grade: 8 }, { weight: 60, grade: 9 }]), { status: 'ok', grade: 8.6, weight: 100 });
  assert.equal(weightedComponentGrade([{ weight: 30, grade: 8 }]).status, 'weight-mismatch');
  assert.equal(weightedComponentGrade([{ weight: 120, grade: 8 }]).status, 'invalid');
  assert.equal(weightedComponentGrade([{ weight: 100, grade: 11 }]).status, 'invalid');
});
