import client from './client.js';

export const getStudentResult = async (studentId, examId) => {
  const response = await client.get(`/results/student/${studentId}`, { params: { examId } });
  return response.data.data;
};

// params: { examId, departmentId, year, semester }
export const getClassSummary = async (params) => {
  const response = await client.get('/results/class', { params });
  return response.data.data;
};
