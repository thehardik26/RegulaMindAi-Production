import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import {
  Box,
  Typography,
  Paper,
  Grid,
  TextField,
  MenuItem,
  Button,
  Alert,
  Stack,
  Chip,
  CircularProgress,
} from '@mui/material';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import { listDocuments } from '../../api/documentsApi';
import { runGapAssessment, updateGapStatus } from '../../api/gapAnalysisApi';

const STATUS_COLORS = {
  potential: 'warning',
  confirmed: 'error',
  rejected: 'default',
  amended: 'info',
};

export default function ComplianceGapAnalysisPage() {
  const canEdit = useSelector((state) =>
    state.auth.user?.roles?.some((r) => r === 'analyst' || r === 'admin')
  );
  const [versions, setVersions] = useState([]);
  const [title, setTitle] = useState('');
  const [regId, setRegId] = useState('');
  const [intId, setIntId] = useState('');
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listDocuments()
      .then((docs) => {
        const flat = docs.flatMap((d) =>
          (d.versions || []).map((v) => ({
            id: v.id,
            label: `${d.title} [${d.regulator}] (v${v.version_number})`,
          }))
        );
        setVersions(flat);
      })
      .catch(() => setError('Failed to load document versions.'));
  }, []);

  const handleRun = async () => {
    if (!title.trim() || !regId || !intId || regId === intId) {
      setError('Enter an assessment title and select two different document versions.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await runGapAssessment({
        title: title.trim(),
        regulatoryVersionId: regId,
        internalPolicyVersionId: intId,
      });
      setAssessment(data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Gap analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (gapId, newStatus) => {
    try {
      await updateGapStatus(gapId, newStatus);
      setAssessment((prev) => ({
        ...prev,
        gaps: prev.gaps.map((g) =>
          g.id === gapId ? { ...g, analyst_status: newStatus } : g
        ),
      }));
    } catch {
      setError('Failed to update gap status.');
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Compliance Gap Analysis
      </Typography>

      <Paper sx={{ p: 3, mb: 3 }}>
        {!canEdit && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Viewer access is read-only. Running gap analyses and updating findings requires an Analyst or Admin role.
          </Alert>
        )}
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 3 }}>
            <TextField
              fullWidth
              size="small"
              label="Assessment Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 3.5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="External Regulation"
              value={regId}
              onChange={(e) => setRegId(e.target.value)}
            >
              {versions.map((v) => (
                <MenuItem key={v.id} value={v.id}>{v.label}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, md: 3.5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Internal Policy / SOP"
              value={intId}
              onChange={(e) => setIntId(e.target.value)}
            >
              {versions.map((v) => (
                <MenuItem key={v.id} value={v.id}>{v.label}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, md: 2 }}>
            <Button
              fullWidth
              variant="contained"
              onClick={handleRun}
              disabled={loading || !canEdit}
              startIcon={loading ? <CircularProgress color="inherit" size={18} /> : <FactCheckIcon />}
            >
              {loading ? 'Analyzing...' : 'Analyze'}
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {assessment && (
        <Stack spacing={2}>
          <Typography variant="h6" fontWeight={600}>
            {assessment.title} — {assessment.gaps.length} Potential Gap(s)
          </Typography>
          {assessment.gaps.map((g) => (
            <Paper key={g.id} variant="outlined" sx={{ p: 2.5 }}>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 1,
                }}
              >
                <Chip
                  size="small"
                  label={`Status: ${g.analyst_status.toUpperCase()}`}
                  color={STATUS_COLORS[g.analyst_status] || 'default'}
                />
                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    disabled={!canEdit}
                    onClick={() => handleStatusChange(g.id, 'confirmed')}
                  >
                    Confirm Gap
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="info"
                    disabled={!canEdit}
                    onClick={() => handleStatusChange(g.id, 'amended')}
                  >
                    Amend
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={!canEdit}
                    onClick={() => handleStatusChange(g.id, 'rejected')}
                  >
                    Reject
                  </Button>
                </Stack>
              </Box>
              <Typography variant="subtitle2" fontWeight={700}>
                Regulatory Requirement
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                {g.requirement_summary}
              </Typography>
              <Typography variant="subtitle2" fontWeight={700}>
                Internal Control
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                {g.internal_control_summary || 'No corresponding control identified.'}
              </Typography>
              <Typography variant="subtitle2" fontWeight={700}>
                AI Finding (Requires Human Review)
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {g.ai_finding}
              </Typography>
            </Paper>
          ))}
        </Stack>
      )}
    </Box>
  );
}
