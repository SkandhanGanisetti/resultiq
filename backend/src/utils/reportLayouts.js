import {
  COLORS,
  drawDetails,
  drawHeader,
  drawHeading,
  drawNote,
  drawStatBoxes,
  drawTable,
  resultColor,
} from './pdf.js';

const STATUS_TEXT = { pass: 'Pass', fail: 'Fail', absent: 'Absent', pending: 'Pending' };
const STATUS_COLOR = { pass: COLORS.pass, fail: COLORS.fail, absent: COLORS.fail, pending: COLORS.muted };

const marksText = (value) => (value === null || value === undefined ? '-' : String(value));
const percentText = (value) => (value === null || value === undefined ? '-' : `${value}%`);

export function drawResultCard(doc, data, { includeRank = true } = {}) {
  const { student, exam, result, classComparison } = data;

  drawHeader(doc, 'Result card', exam.name);
  drawDetails(
    doc,
    [
      ['Student', student.fullName],
      ['Enrollment no.', student.enrollmentNo],
      ['Department', student.department.name],
      ['Year / Semester', `${student.year} / ${student.semester}`],
    ],
    [
      ['Exam', exam.name],
      ['Academic year', exam.academicYear],
      ['Exam date', exam.examDate ?? '-'],
    ]
  );

  const boxes = [
    { label: 'Total marks', value: `${result.totalMarks} / ${result.maxTotal}` },
    { label: 'Percentage', value: percentText(result.percentage) },
    { label: 'Grade', value: result.grade ?? '-' },
    { label: 'Result', value: result.result, color: resultColor(result.result) },
  ];
  if (includeRank && result.complete && classComparison.rank) {
    boxes.push({ label: 'Class rank', value: `${classComparison.rank} of ${classComparison.classSize}` });
  }
  drawStatBoxes(doc, boxes);

  drawHeading(doc, 'Subject-wise marks');
  drawTable(
    doc,
    [
      { label: 'Code', width: 1.2 },
      { label: 'Subject', width: 3.2 },
      { label: 'Max', width: 1, align: 'right' },
      { label: 'Pass', width: 1, align: 'right' },
      { label: 'Obtained', width: 1.3, align: 'right' },
      { label: 'Status', width: 1.3 },
    ],
    result.subjects.map((row) => [
      row.code,
      row.name,
      String(row.maxMarks),
      String(row.passingMarks),
      row.isAbsent ? 'AB' : marksText(row.marksObtained),
      { text: STATUS_TEXT[row.status], color: STATUS_COLOR[row.status] },
    ])
  );

  if (!result.complete) {
    drawNote(doc, 'Marks for some subjects have not been entered yet, so the percentage and grade are not available.');
  }
  if (classComparison.classAverage !== null) {
    drawNote(doc, `Class average: ${classComparison.classAverage}%`);
  }
}

export function drawClassSummary(doc, data, filterText) {
  const { exam, summary, gradeDistribution, subjectStats, ranking, incomplete } = data;

  drawHeader(doc, 'Class performance summary', `${exam.name} - ${exam.academicYear}${filterText ? ` - ${filterText}` : ''}`);

  drawStatBoxes(doc, [
    { label: 'Students', value: String(summary.studentCount) },
    { label: 'Pass rate', value: percentText(summary.passPercentage) },
    { label: 'Average', value: percentText(summary.averagePercentage) },
    { label: 'Highest', value: percentText(summary.highest?.percentage) },
    { label: 'Lowest', value: percentText(summary.lowest?.percentage) },
  ]);

  drawHeading(doc, 'Grade distribution');
  drawStatBoxes(
    doc,
    gradeDistribution.map((row) => ({ label: `Grade ${row.grade}`, value: String(row.count) }))
  );

  drawHeading(doc, 'Subject-wise performance');
  drawTable(
    doc,
    [
      { label: 'Code', width: 1.2 },
      { label: 'Subject', width: 3 },
      { label: 'Average', width: 1.1, align: 'right' },
      { label: 'Highest', width: 1.1, align: 'right' },
      { label: 'Lowest', width: 1.1, align: 'right' },
      { label: 'Pass rate', width: 1.2, align: 'right' },
    ],
    subjectStats.map((row) => [
      row.code,
      row.name,
      marksText(row.average),
      marksText(row.highest),
      marksText(row.lowest),
      percentText(row.passRate),
    ])
  );

  drawHeading(doc, 'Ranking');
  if (ranking.length === 0) {
    drawNote(doc, 'No student has a complete result yet.');
  } else {
    drawTable(
      doc,
      [
        { label: 'Rank', width: 0.8 },
        { label: 'Enrollment no.', width: 1.7 },
        { label: 'Name', width: 3 },
        { label: 'Total', width: 1.2, align: 'right' },
        { label: '%', width: 1, align: 'right' },
        { label: 'Grade', width: 0.9 },
        { label: 'Result', width: 1 },
      ],
      ranking.map((row) => [
        String(row.rank),
        row.enrollmentNo,
        row.fullName,
        `${row.totalMarks}/${row.maxTotal}`,
        percentText(row.percentage),
        row.grade ?? '-',
        { text: row.result, color: resultColor(row.result) },
      ])
    );
  }

  if (incomplete.length > 0) {
    drawNote(doc, `${incomplete.length} student(s) are not ranked because some marks are still missing.`);
  }
}
