import axiosClient from './axiosClient';

export const runGapAssessment = async ({ title, regulatoryVersionId, internalPolicyVersionId }) => {
  const { data } = await axiosClient.post('/gap-analysis/assess', {
    title,
    regulatory_version_id: Number(regulatoryVersionId),
    internal_policy_version_id: Number(internalPolicyVersionId),
  });
  return data;
};

export const updateGapStatus = async (gapId, analystStatus) => {
  const { data } = await axiosClient.patch(`/gap-analysis/gaps/${gapId}/status`, {
    analyst_status: analystStatus,
  });
  return data;
};
