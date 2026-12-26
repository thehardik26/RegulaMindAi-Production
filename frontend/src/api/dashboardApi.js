import axiosClient from './axiosClient';

export const getDashboardSummary = async () => {
  const { data } = await axiosClient.get('/dashboard/summary');
  return data;
};
