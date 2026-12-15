import client from './client.js';

// params: { search, status, semester, page, limit }
export const listExams = async (params) => {
  const response = await client.get('/exams', { params });
  return response.data.data; // { items, pagination }
};

export const getExam = async (id) => {
  const response = await client.get(`/exams/${id}`);
  return response.data.data.exam;
};

export const createExam = async (payload) => {
  const response = await client.post('/exams', payload);
  return response.data.data.exam;
};

export const updateExam = async (id, payload) => {
  const response = await client.put(`/exams/${id}`, payload);
  return response.data.data.exam;
};

export const setExamStatus = async (id, status) => {
  const response = await client.patch(`/exams/${id}/status`, { status });
  return response.data.data.exam;
};

export const deleteExam = async (id) => {
  await client.delete(`/exams/${id}`);
};
