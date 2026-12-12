import api from './axios';

export const caseApi = {
  getCases: (params) => api.get('/cases', { params }).then((r) => r.data),
  getCaseById: (id) => api.get(`/cases/${id}`).then((r) => r.data),
  createCase: (payload) => api.post('/cases', payload).then((r) => r.data),
  assignCase: (id, payload) =>
    api.patch(`/cases/${id}/assign`, payload).then((r) => r.data),
  updateStatus: (id, payload) =>
    api.patch(`/cases/${id}/status`, payload).then((r) => r.data),
  updatePriority: (id, payload) =>
    api.patch(`/cases/${id}/priority`, payload).then((r) => r.data),
  scheduleFollowUp: (id, payload) =>
    api.patch(`/cases/${id}/followup`, payload).then((r) => r.data),
  submitFeedback: (id, payload) =>
    api.post(`/cases/${id}/feedback`, payload).then((r) => r.data),
  addComment: (id, payload) =>
    api.post(`/cases/${id}/comments`, payload).then((r) => r.data),
};
