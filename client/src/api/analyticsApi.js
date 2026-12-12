import api from './axios';

export const analyticsApi = {
  getOverview: () => api.get('/analytics/overview').then((r) => r.data),
};
