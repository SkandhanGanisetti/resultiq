import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addRanks, calculateResult, gradeForPercentage, round2 } from '../src/utils/results.js';

const gradeScale = [
  { grade: 'A+', minPercentage: 90 },
  { grade: 'A', minPercentage: 80 },
  { grade: 'B+', minPercentage: 70 },
  { grade: 'B', minPercentage: 60 },
  { grade: 'C', minPercentage: 50 },
  { grade: 'D', minPercentage: 40 },
  { grade: 'F', minPercentage: 0 },
];

const subjects = [
  { examSubjectId: 1, code: 'S1', name: 'One', maxMarks: 100, passingMarks: 40 },
  { examSubjectId: 2, code: 'S2', name: 'Two', maxMarks: 100, passingMarks: 40 },
];

const marks = (a, b) => ({
  1: { marksObtained: a, isAbsent: false },
  2: { marksObtained: b, isAbsent: false },
});

describe('gradeForPercentage', () => {
  it('uses the highest grade whose minimum is reached', () => {
    assert.equal(gradeForPercentage(95, gradeScale), 'A+');
    assert.equal(gradeForPercentage(75, gradeScale), 'B+');
    assert.equal(gradeForPercentage(45, gradeScale), 'D');
  });

  it('treats the minimum itself as part of the grade', () => {
    assert.equal(gradeForPercentage(90, gradeScale), 'A+');
    assert.equal(gradeForPercentage(89.99, gradeScale), 'A');
    assert.equal(gradeForPercentage(40, gradeScale), 'D');
    assert.equal(gradeForPercentage(39.99, gradeScale), 'F');
    assert.equal(gradeForPercentage(0, gradeScale), 'F');
  });

  it('gives no grade without a percentage or a scale', () => {
    assert.equal(gradeForPercentage(null, gradeScale), null);
    assert.equal(gradeForPercentage(80, []), null);
  });
});

describe('calculateResult', () => {
  it('adds marks, works out the percentage and passes a student who clears every subject', () => {
    const result = calculateResult(subjects, marks(80, 90), gradeScale);
    assert.equal(result.totalMarks, 170);
    assert.equal(result.maxTotal, 200);
    assert.equal(result.percentage, 85);
    assert.equal(result.grade, 'A');
    assert.equal(result.result, 'Pass');
    assert.equal(result.complete, true);
  });

  it('passes a subject at exactly the passing marks and fails it one mark below', () => {
    assert.equal(calculateResult(subjects, marks(40, 40), gradeScale).result, 'Pass');
    const below = calculateResult(subjects, marks(39, 90), gradeScale);
    assert.equal(below.result, 'Fail');
    assert.equal(below.subjects[0].status, 'fail');
    assert.equal(below.subjectsFailed, 1);
  });

  it('fails a student with a high total if one subject is failed', () => {
    const result = calculateResult(subjects, marks(10, 100), gradeScale);
    assert.equal(result.percentage, 55);
    assert.equal(result.result, 'Fail');
  });

  it('counts an absent subject as zero marks and a failure', () => {
    const result = calculateResult(
      subjects,
      { 1: { marksObtained: 80, isAbsent: false }, 2: { marksObtained: null, isAbsent: true } },
      gradeScale
    );
    assert.equal(result.totalMarks, 80);
    assert.equal(result.percentage, 40);
    assert.equal(result.subjects[1].status, 'absent');
    assert.equal(result.result, 'Fail');
  });

  it('stays incomplete, with no percentage or grade, while a subject has no marks', () => {
    const result = calculateResult(subjects, { 1: { marksObtained: 90, isAbsent: false } }, gradeScale);
    assert.equal(result.complete, false);
    assert.equal(result.result, 'Incomplete');
    assert.equal(result.percentage, null);
    assert.equal(result.grade, null);
    assert.equal(result.subjects[1].status, 'pending');
    assert.equal(result.totalMarks, 90);
  });

  it('keeps zero marks different from marks not entered', () => {
    const result = calculateResult(subjects, marks(0, 0), gradeScale);
    assert.equal(result.complete, true);
    assert.equal(result.percentage, 0);
    assert.equal(result.grade, 'F');
  });

  it('handles decimal marks and rounds to two places', () => {
    const result = calculateResult(subjects, marks(33.33, 33.33), gradeScale);
    assert.equal(result.totalMarks, 66.66);
    assert.equal(result.percentage, 33.33);
  });

  it('has no result for an exam with no subjects', () => {
    const result = calculateResult([], {}, gradeScale);
    assert.equal(result.complete, false);
    assert.equal(result.result, 'Incomplete');
  });
});

describe('addRanks', () => {
  const entry = (name, total, complete = true) => ({ name, result: { complete, totalMarks: total } });

  it('ranks by total marks, highest first', () => {
    const ranked = addRanks([entry('a', 300), entry('b', 450), entry('c', 380)]);
    assert.deepEqual(ranked.map((e) => e.rank), [3, 1, 2]);
  });

  it('gives tied students the same rank and skips the next one', () => {
    const ranked = addRanks([entry('a', 400), entry('b', 400), entry('c', 300)]);
    assert.deepEqual(ranked.map((e) => e.rank), [1, 1, 3]);
  });

  it('leaves incomplete results unranked and out of the count', () => {
    const ranked = addRanks([entry('a', 400), entry('b', 999, false), entry('c', 300)]);
    assert.deepEqual(ranked.map((e) => e.rank), [1, null, 2]);
  });
});

describe('round2', () => {
  it('rounds half values up and avoids floating point noise', () => {
    assert.equal(round2(1.005), 1.01);
    assert.equal(round2(0.1 + 0.2), 0.3);
    assert.equal(round2(69.966), 69.97);
  });
});
