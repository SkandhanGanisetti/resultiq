import client from './client.js';

// params: { departmentId, year, semester, search }
export const getMarksSheet = async (examId, params) => {
  const response = await client.get(`/exams/${examId}/marks`, { params });
  return response.data.data; // { exam, subjects, students }
};

// entries: [{ studentId, examSubjectId, marksObtained, isAbsent }]
export const saveMarks = async (examId, entries) => {
  const response = await client.put(`/exams/${examId}/marks`, { entries });
  return response.data.data; // { saved, cleared }
};

export const importMarksCsv = async (examId, csv) => {
  const response = await client.post(`/exams/${examId}/marks/import`, { csv });
  return response.data.data; // { saved, cleared, students }
};
