import api from './api';

export const adminStudentService = {
  list: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== null && value !== ''
      )
    );
    const { data } = await api.get('/admin/students', { params: cleanParams });
    return data;
  },
};

export default adminStudentService;
