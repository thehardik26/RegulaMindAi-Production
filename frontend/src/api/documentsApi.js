import axiosClient from './axiosClient';

export const listDocuments = async () => {
  const { data } = await axiosClient.get('/documents/');
  return data;
};

export const uploadDocument = async (formData) => {
  const { data } = await axiosClient.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};
