import axiosClient from './axiosClient';

export const listActions = async () => {
  const { data } = await axiosClient.get('/actions/');
  return data;
};

export const createAction = async (payload) => {
  const { data } = await axiosClient.post('/actions/', payload);
  return data;
};

export const updateActionStatus = async (actionId, status) => {
  const { data } = await axiosClient.patch(`/actions/${actionId}/status`, { status });
  return data;
};
