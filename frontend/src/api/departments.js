import client from './client.js';

export const listDepartments = async () => {
  const response = await client.get('/departments');
  return response.data.data.departments;
};

export const createDepartment = async (payload) => {
  const response = await client.post('/departments', payload);
  return response.data.data.department;
};

export const updateDepartment = async (id, payload) => {
  const response = await client.put(`/departments/${id}`, payload);
  return response.data.data.department;
};

export const deleteDepartment = async (id) => {
  await client.delete(`/departments/${id}`);
};
