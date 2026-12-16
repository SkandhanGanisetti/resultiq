import client from './client.js';

export const loginRequest = async ({ username, password, role }) => {
  const response = await client.post('/auth/login', { username, password, role });
  return response.data.data; // { token, user }
};

export const getMe = async () => {
  const response = await client.get('/auth/me');
  return response.data.data.user;
};

export const changePassword = async ({ currentPassword, newPassword }) => {
  await client.post('/auth/change-password', { currentPassword, newPassword });
};
