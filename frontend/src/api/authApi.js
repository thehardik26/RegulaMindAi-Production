import axiosClient from './axiosClient';

export const loginUser = async (email, password) => {
  const { data } = await axiosClient.post('/auth/login', { email, password });
  return data;
};

export const registerUser = async ({ email, fullName, password, role = 'analyst' }) => {
  const { data } = await axiosClient.post('/auth/register', {
    email,
    full_name: fullName,
    password,
    role,
  });
  return data;
};

export const fetchCurrentUser = async () => {
  const { data } = await axiosClient.get('/auth/me');
  return data;
};
