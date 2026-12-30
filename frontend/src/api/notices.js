import client from './client.js';

// Admin: every notice, including expired ones.
export const listNotices = async () => {
  const response = await client.get('/notices');
  return response.data.data.notices;
};

export const createNotice = async (payload) => {
  const response = await client.post('/notices', payload);
  return response.data.data.notice;
};

export const updateNotice = async (id, payload) => {
  const response = await client.put(`/notices/${id}`, payload);
  return response.data.data.notice;
};

export const deleteNotice = async (id) => {
  await client.delete(`/notices/${id}`);
};

// Student: notices that have not expired.
export const getMyNotices = async () => {
  const response = await client.get('/me/notices');
  return response.data.data.notices;
};

export const getUnreadCount = async () => {
  const response = await client.get('/me/notices/unread-count');
  return response.data.data.count;
};

export const markNoticesRead = async () => {
  await client.post('/me/notices/read');
};
