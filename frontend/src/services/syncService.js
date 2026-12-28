import api from './api';

export const syncService = {
  getStatus: async () => {
    const { data } = await api.get('/admin/sync/status');
    return data;
  },
  getLogs: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ''
      )
    );
    const { data } = await api.get('/admin/sync/logs', { params: cleanParams });
    return data;
  },
  triggerSync: async (providerId) => {
    const { data } = await api.post(`/admin/sync/${encodeURIComponent(providerId)}`);
    return data;
  },
};

export default syncService;
