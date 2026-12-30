import api from './api';

export const eventService = {
  list: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ''
      )
    );
    const { data } = await api.get('/events', { params: cleanParams });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/events/${id}`);
    return data;
  },
  getRegistered: async () => {
    const { data } = await api.get('/events/registered');
    return data;
  },
  register: async (id) => {
    const { data } = await api.post(`/events/${id}/register`);
    return data;
  },
  cancelRegistration: async (id) => {
    const { data } = await api.delete(`/events/${id}/register`);
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/events', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/events/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/events/${id}`);
    return data;
  },
  getRegistrations: async (id) => {
    const { data } = await api.get(`/events/${id}/registrations`);
    return data;
  },
  getUploadStatus: async () => {
    const { data } = await api.get('/events/upload-status');
    return data;
  },
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await api.post('/events/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  cleanupUploadedImage: async (publicId) => {
    if (!publicId) return null;
    const { data } = await api.delete('/events/upload-image', { data: { publicId } });
    return data;
  },
};

export default eventService;
