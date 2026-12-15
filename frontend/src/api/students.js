import client from './client.js';

// params: { search, departmentId, year, semester, page, limit }
export const listStudents = async (params) => {
  const response = await client.get('/students', { params });
  return response.data.data; // { items, pagination }
};

export const getStudent = async (id) => {
  const response = await client.get(`/students/${id}`);
  return response.data.data.student;
};

export const createStudent = async (payload) => {
  const response = await client.post('/students', payload);
  return response.data.data.student;
};

export const updateStudent = async (id, payload) => {
  const response = await client.put(`/students/${id}`, payload);
  return response.data.data.student;
};

export const deleteStudent = async (id) => {
  await client.delete(`/students/${id}`);
};
