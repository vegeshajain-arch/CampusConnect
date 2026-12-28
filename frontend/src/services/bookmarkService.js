import api from './api';

export const bookmarkService = {
  list: async () => {
    const { data } = await api.get('/bookmarks');
    return data;
  },
  add: async (opportunityId) => {
    const { data } = await api.post(`/bookmarks/${opportunityId}`);
    return data;
  },
  remove: async (opportunityId) => {
    const { data } = await api.delete(`/bookmarks/${opportunityId}`);
    return data;
  },
};

export default bookmarkService;
