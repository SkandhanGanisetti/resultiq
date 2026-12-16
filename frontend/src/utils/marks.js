const MARK_PATTERN = /^\d+(\.\d{1,2})?$/;

export const cellKey = (studentId, examSubjectId) => `${studentId}:${examSubjectId}`;

// Turns the sheet from the API into the editable form values.
export function sheetToValues(sheet) {
  const values = {};
  sheet.students.forEach((student) => {
    sheet.subjects.forEach((subject) => {
      const mark = student.marks[subject.examSubjectId];
      values[cellKey(student.id, subject.examSubjectId)] = {
        marks: mark && mark.marksObtained !== null ? String(mark.marksObtained) : '',
        absent: Boolean(mark?.isAbsent),
      };
    });
  });
  return values;
}

// Returns an error text for one cell, or '' when it is fine.
export function cellError(value, maxMarks) {
  if (!value || value.absent || value.marks === '') return '';
  if (!MARK_PATTERN.test(value.marks)) return 'Invalid';
  if (Number(value.marks) > maxMarks) return `Max ${maxMarks}`;
  return '';
}

// Template file: one row per student, one column per subject code.
export function buildTemplateCsv(sheet) {
  const header = ['enrollment_no', ...sheet.subjects.map((subject) => subject.code)].join(',');
  const rows = sheet.students.map((student) =>
    [student.enrollmentNo, ...sheet.subjects.map(() => '')].join(',')
  );
  return [header, ...rows].join('\n') + '\n';
}

export function downloadTextFile(filename, text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const readFileAsText = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The file could not be read'));
    reader.readAsText(file);
  });
