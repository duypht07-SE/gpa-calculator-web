export const DEFAULT_SCALE = [
  { min: 8.5, letter: 'A', points: 4 }, { min: 8, letter: 'B+', points: 3.5 },
  { min: 7, letter: 'B', points: 3 }, { min: 6.5, letter: 'C+', points: 2.5 },
  { min: 5.5, letter: 'C', points: 2 }, { min: 5, letter: 'D+', points: 1.5 },
  { min: 4, letter: 'D', points: 1 }, { min: 0, letter: 'F', points: 0 },
];

export function grade10To4(grade, scale = DEFAULT_SCALE) {
  if (!Number.isFinite(grade) || grade < 0 || grade > 10) return null;
  const sorted = [...scale].sort((a, b) => b.min - a.min);
  return sorted.find((item) => grade >= item.min)?.points ?? 0;
}

export function coursePoints(course, scale = DEFAULT_SCALE) {
  if (Number.isFinite(course.grade4)) return course.grade4;
  return grade10To4(course.grade10, scale);
}

export function summarize(courses, scale = DEFAULT_SCALE) {
  let enrolledCredits = 0;
  let gradedCredits = 0;
  let earnedCredits = 0;
  let weightedPoints = 0;
  let gradedCourses = 0;
  for (const course of courses) {
    if (course.includeInGpa === false) continue;
    const credits = Number(course.credits);
    if (!Number.isFinite(credits) || credits <= 0) continue;
    enrolledCredits += credits;
    const points = coursePoints(course, scale);
    if (points === null || !Number.isFinite(points)) continue;
    gradedCredits += credits;
    gradedCourses += 1;
    weightedPoints += points * credits;
    if (points > 0) earnedCredits += credits;
  }
  return {
    gpa: gradedCredits ? weightedPoints / gradedCredits : null,
    enrolledCredits, gradedCredits, earnedCredits, gradedCourses,
  };
}

export function summarizeBySemester(courses, scale = DEFAULT_SCALE) {
  const groups = new Map();
  for (const course of courses) {
    if (course.includeInGpa === false) continue;
    const semester = String(course.semester || 'Chưa phân kỳ').trim() || 'Chưa phân kỳ';
    if (!groups.has(semester)) groups.set(semester, []);
    groups.get(semester).push(course);
  }
  return [...groups].map(([semester, items]) => ({ semester, ...summarize(items, scale) }));
}

export function requiredFutureGpa(currentGpa, gradedCredits, targetGpa, totalCredits) {
  if (![currentGpa, gradedCredits, targetGpa, totalCredits].every(Number.isFinite) ||
      currentGpa < 0 || currentGpa > 4 || gradedCredits < 0 || targetGpa < 0 || targetGpa > 4 ||
      totalCredits <= 0 || gradedCredits > totalCredits) return { status: 'invalid', requiredGpa: null };
  const remainingCredits = totalCredits - gradedCredits;
  if (remainingCredits === 0) {
    return { status: currentGpa >= targetGpa ? 'achieved' : 'complete-below-target', requiredGpa: null, remainingCredits };
  }
  const requiredGpa = (targetGpa * totalCredits - currentGpa * gradedCredits) / remainingCredits;
  if (requiredGpa <= 0) return { status: 'achieved', requiredGpa: 0, remainingCredits };
  if (requiredGpa > 4) return { status: 'unreachable', requiredGpa, remainingCredits };
  return { status: 'possible', requiredGpa, remainingCredits };
}

export function weightedComponentGrade(components) {
  if (!Array.isArray(components) || components.length === 0) return { status: 'empty', grade: null, weight: 0 };
  let weight = 0;
  let weightedGrade = 0;
  for (const component of components) {
    const w = Number(component.weight);
    const grade = Number(component.grade);
    if (!Number.isFinite(w) || w < 0 || w > 100 || !Number.isFinite(grade) || grade < 0 || grade > 10) {
      return { status: 'invalid', grade: null, weight };
    }
    weight += w;
    weightedGrade += w * grade;
  }
  if (Math.abs(weight - 100) > 1e-8) return { status: 'weight-mismatch', grade: null, weight };
  return { status: 'ok', grade: weightedGrade / 100, weight };
}
