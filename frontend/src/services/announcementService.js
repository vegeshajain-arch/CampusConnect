import api from './api';

export const announcementService = {
  list: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ''
      )
    );
    const { data } = await api.get('/announcements', { params: cleanParams });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/announcements/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/announcements', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/announcements/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/announcements/${id}`);
    return data;
  },
};

export default announcementService;
