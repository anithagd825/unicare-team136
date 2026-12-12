import api from './axios';

export const userApi = {
  getStaffDirectory: (params) =>
    api.get('/users/staff', { params }).then((r) => r.data),
  getAllUsers: (params) => api.get('/users', { params }).then((r) => r.data),
  createUser: (payload) => api.post('/users', payload).then((r) => r.data),
  updateUser: (id, payload) =>
    api.patch(`/users/${id}`, payload).then((r) => r.data),
};
