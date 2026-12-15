import client from './client.js';

// params: { search, departmentId }
export const listSubjects = async (params) => {
  const response = await client.get('/subjects', { params });
  return response.data.data.subjects;
};

export const createSubject = async (payload) => {
  const response = await client.post('/subjects', payload);
  return response.data.data.subject;
};

export const updateSubject = async (id, payload) => {
  const response = await client.put(`/subjects/${id}`, payload);
  return response.data.data.subject;
};

export const deleteSubject = async (id) => {
  await client.delete(`/subjects/${id}`);
};
