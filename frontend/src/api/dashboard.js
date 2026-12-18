import client from './client.js';

// examId is optional: without it the server picks the newest exam that has marks.
export const getDashboard = async (examId) => {
  const response = await client.get('/dashboard', { params: examId ? { examId } : undefined });
  return response.data.data;
};
