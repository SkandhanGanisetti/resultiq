import client from './client.js';

// Reads the file name the server chose from the Content-Disposition header.
function fileNameFrom(header) {
  const match = /filename="?([^";]+)"?/i.exec(header ?? '');
  return match ? match[1] : null;
}

// With responseType "blob" an error body also arrives as a Blob,
// so turn it back into JSON to let getErrorMessage read the message.
async function unwrapBlobError(error) {
  const body = error.response?.data;
  if (body instanceof Blob) {
    try {
      error.response.data = JSON.parse(await body.text());
    } catch {
      error.response.data = {};
    }
  }
  return error;
}

async function saveFile(url, params, fallbackName) {
  let response;
  try {
    response = await client.get(url, { params, responseType: 'blob' });
  } catch (error) {
    throw await unwrapBlobError(error);
  }

  const link = document.createElement('a');
  const objectUrl = URL.createObjectURL(response.data);
  link.href = objectUrl;
  link.download = fileNameFrom(response.headers['content-disposition']) ?? fallbackName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

// params: { examId, departmentId, year, semester }
export const downloadClassPdf = (params) => saveFile('/reports/class/pdf', params, 'class-summary.pdf');
export const downloadClassCsv = (params) => saveFile('/reports/class/csv', params, 'class-results.csv');

export const downloadStudentPdf = (studentId, examId) =>
  saveFile(`/reports/student/${studentId}/pdf`, { examId }, 'result.pdf');
export const downloadStudentCsv = (studentId, examId) =>
  saveFile(`/reports/student/${studentId}/csv`, { examId }, 'result.csv');

// Student portal: only the logged-in student's own published result.
export const downloadMyResultPdf = (examId) => saveFile(`/me/results/${examId}/pdf`, undefined, 'my-result.pdf');
