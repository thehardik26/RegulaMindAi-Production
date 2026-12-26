import axiosClient from './axiosClient';

export const askComplianceQuestion = async ({ question, regulator = null, top_k = 5 }) => {
  const { data } = await axiosClient.post('/chat/ask', {
    question,
    regulator: regulator || null,
    top_k,
  });
  return data;
};
