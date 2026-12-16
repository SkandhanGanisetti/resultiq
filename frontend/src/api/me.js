import client from './client.js';

export const getMyProfile = async () => {
  const response = await client.get('/me/profile');
  return response.data.data.student;
};

// { student, exams: [{ exam, result }] } for every published exam that has marks
export const getMyResults = async () => {
  const response = await client.get('/me/results');
  return response.data.data;
};

export const getMyResultDetail = async (examId) => {
  const response = await client.get(`/me/results/${examId}`);
  return response.data.data;
};
