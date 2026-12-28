import { describe, expect, it } from 'vitest';
import { formatDate, formatMarks, formatPercent, semesterLabel, yearLabel } from '../src/utils/formatters.js';
import { buildTemplateCsv, cellError, cellKey, sheetToValues } from '../src/utils/marks.js';
import { homePathForRole } from '../src/utils/roles.js';

describe('formatters', () => {
  it('writes year and semester labels', () => {
    expect(yearLabel(1)).toBe('1st year');
    expect(yearLabel(2)).toBe('2nd year');
    expect(yearLabel(3)).toBe('3rd year');
    expect(yearLabel(4)).toBe('4th year');
    expect(semesterLabel(5)).toBe('Semester 5');
  });

  it('formats dates and shows a dash when there is none', () => {
    expect(formatDate('2026-10-15')).toBe('15 Oct 2026');
    expect(formatDate(null)).toBe('—');
  });

  it('formats marks and percentages, keeping zero', () => {
    expect(formatMarks('75.50')).toBe('75.5');
    expect(formatMarks(0)).toBe('0');
    expect(formatMarks(null)).toBe('—');
    expect(formatPercent(85)).toBe('85.00%');
    expect(formatPercent(undefined)).toBe('—');
  });
});

describe('marks sheet helpers', () => {
  it('accepts blank, absent and valid marks', () => {
    expect(cellError({ marks: '', absent: false }, 100)).toBe('');
    expect(cellError({ marks: '99.5', absent: false }, 100)).toBe('');
    expect(cellError({ marks: '150', absent: true }, 100)).toBe('');
  });

  it('flags marks above the maximum or not written as a number', () => {
    expect(cellError({ marks: '101', absent: false }, 100)).toBe('Max 100');
    expect(cellError({ marks: 'abc', absent: false }, 100)).toBe('Invalid');
    expect(cellError({ marks: '-5', absent: false }, 100)).toBe('Invalid');
    expect(cellError({ marks: '12.345', absent: false }, 100)).toBe('Invalid');
  });

  const sheet = {
    subjects: [{ examSubjectId: 10, code: 'CS501' }, { examSubjectId: 11, code: 'CS502' }],
    students: [
      { id: 1, enrollmentNo: '22B81A0501', marks: { 10: { marksObtained: 80, isAbsent: false } } },
      { id: 2, enrollmentNo: '22B81A0502', marks: { 11: { marksObtained: null, isAbsent: true } } },
    ],
  };

  it('turns the saved sheet into form values', () => {
    const values = sheetToValues(sheet);
    expect(values[cellKey(1, 10)]).toEqual({ marks: '80', absent: false });
    expect(values[cellKey(1, 11)]).toEqual({ marks: '', absent: false });
    expect(values[cellKey(2, 11)]).toEqual({ marks: '', absent: true });
  });

  it('builds a template with one column per subject and one row per student', () => {
    expect(buildTemplateCsv(sheet)).toBe('enrollment_no,CS501,CS502\n22B81A0501,,\n22B81A0502,,\n');
  });
});

describe('roles', () => {
  it('sends each role to its own home page', () => {
    expect(homePathForRole('admin')).toBe('/admin/dashboard');
    expect(homePathForRole('student')).toBe('/student/results');
  });
});
