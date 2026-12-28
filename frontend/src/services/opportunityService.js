import api from './api';

export const opportunityService = {
  list: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ''
      )
    );
    const { data } = await api.get('/opportunities', { params: cleanParams });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/opportunities/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/opportunities', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/opportunities/${id}`, payload);
    return data;
  },
  updateStatus: async (id, status) => {
    const { data } = await api.patch(`/opportunities/${id}/status`, { status });
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/opportunities/${id}`);
    return data;
  },
  getStudentDashboard: async () => {
    const { data } = await api.get('/opportunities/dashboard/student');
    return data;
  },
  getAdminStats: async () => {
    const { data } = await api.get('/admin/stats');
    return data;
  },
};

export default opportunityService;
