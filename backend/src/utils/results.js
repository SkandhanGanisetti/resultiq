// Result calculation rules (kept free of database code so they are easy to test):
//  - Total      = sum of marks obtained (an absent subject counts as 0)
//  - Percentage = total / maximum total x 100, rounded to 2 decimals
//  - A subject is failed when the student is absent or scored below the passing marks
//  - Result     = Pass only if no subject is failed
//  - Grade      = taken from the grade scale using the percentage
//  - A result is "Incomplete" while any subject still has no marks entered

export const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

// gradeScale: [{ grade, minPercentage }] sorted from the highest minimum to the lowest
export function gradeForPercentage(percentage, gradeScale) {
  if (percentage === null || percentage === undefined || gradeScale.length === 0) return null;
  const match = gradeScale.find((entry) => percentage >= entry.minPercentage);
  return (match ?? gradeScale[gradeScale.length - 1]).grade;
}

// subjects: [{ examSubjectId, code, name, maxMarks, passingMarks }]
// marksByExamSubject: { [examSubjectId]: { marksObtained: number|null, isAbsent: boolean } }
export function calculateResult(subjects, marksByExamSubject, gradeScale) {
  const rows = subjects.map((subject) => {
    const mark = marksByExamSubject?.[subject.examSubjectId];
    const entered = Boolean(mark);
    const isAbsent = Boolean(mark?.isAbsent);
    const marksObtained = entered && !isAbsent ? mark.marksObtained : null;

    let status = 'pending';
    if (entered) {
      if (isAbsent) status = 'absent';
      else status = marksObtained >= subject.passingMarks ? 'pass' : 'fail';
    }

    return {
      examSubjectId: subject.examSubjectId,
      code: subject.code,
      name: subject.name,
      maxMarks: subject.maxMarks,
      passingMarks: subject.passingMarks,
      marksObtained,
      isAbsent,
      entered,
      status,
    };
  });

  const complete = rows.length > 0 && rows.every((row) => row.entered);
  const totalMarks = round2(rows.reduce((sum, row) => sum + (row.marksObtained ?? 0), 0));
  const maxTotal = rows.reduce((sum, row) => sum + row.maxMarks, 0);
  const percentage = complete && maxTotal > 0 ? round2((totalMarks * 100) / maxTotal) : null;
  const subjectsFailed = rows.filter((row) => row.status === 'fail' || row.status === 'absent').length;

  return {
    subjects: rows,
    complete,
    totalMarks,
    maxTotal,
    percentage,
    grade: complete ? gradeForPercentage(percentage, gradeScale) : null,
    subjectsFailed,
    result: !complete ? 'Incomplete' : subjectsFailed === 0 ? 'Pass' : 'Fail',
  };
}

// Competition ranking by total marks among complete results: 1, 2, 2, 4 ...
// entries: [{ result, ... }]; returns the same entries with a rank (null if incomplete).
export function addRanks(entries) {
  const complete = entries.filter((entry) => entry.result.complete);
  return entries.map((entry) => ({
    ...entry,
    rank: entry.result.complete
      ? 1 + complete.filter((other) => other.result.totalMarks > entry.result.totalMarks).length
      : null,
  }));
}
