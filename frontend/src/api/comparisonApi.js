import axiosClient from './axiosClient';

export const compareVersions = async (previousVersionId, updatedVersionId) => {
  const { data } = await axiosClient.post('/comparisons/compare', {
    previous_version_id: Number(previousVersionId),
    updated_version_id: Number(updatedVersionId),
  });
  return data;
};
