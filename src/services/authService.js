import { get, post } from './http';

export const authApi = {
  login: (username, password) => post('/auth/login', { username, password }),
  me: () => get('/auth/me'),
  logout: (refreshToken) => post('/auth/logout', { refreshToken }),
  changePassword: (currentPassword, newPassword) => post('/auth/change-password', { currentPassword, newPassword }),
};
