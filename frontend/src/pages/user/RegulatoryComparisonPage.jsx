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
  Chip,
  Stack,
  CircularProgress,
} from '@mui/material';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import { listDocuments } from '../../api/documentsApi';
import { compareVersions } from '../../api/comparisonApi';

const CHANGE_COLORS = {
  added: 'success',
  removed: 'error',
  modified: 'warning',
};

export default function RegulatoryComparisonPage() {
  const canEdit = useSelector((state) =>
    state.auth.user?.roles?.some((r) => r === 'analyst' || r === 'admin')
  );
  const [versions, setVersions] = useState([]);
  const [prevId, setPrevId] = useState('');
  const [updId, setUpdId] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listDocuments()
      .then((docs) => {
        const flat = docs.flatMap((d) =>
          (d.versions || []).map((v) => ({
            id: v.id,
            label: `${d.title} (v${v.version_number})`,
          }))
        );
        setVersions(flat);
      })
      .catch(() => setError('Failed to load document versions.'));
  }, []);

  const handleCompare = async () => {
    if (!prevId || !updId || prevId === updId) {
      setError('Select two different document versions to compare.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await compareVersions(prevId, updId);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Comparison failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Regulatory Comparison
      </Typography>

      <Paper sx={{ p: 3, mb: 3 }}>
        {!canEdit && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Viewer access is read-only. Running regulatory comparisons requires an Analyst or Admin role.
          </Alert>
        )}
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 4.5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Previous Version"
              value={prevId}
              onChange={(e) => setPrevId(e.target.value)}
            >
              {versions.map((v) => (
                <MenuItem key={v.id} value={v.id}>{v.label}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, md: 4.5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Updated Version"
              value={updId}
              onChange={(e) => setUpdId(e.target.value)}
            >
              {versions.map((v) => (
                <MenuItem key={v.id} value={v.id}>{v.label}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <Button
              fullWidth
              variant="contained"
              onClick={handleCompare}
              disabled={loading || !canEdit}
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <CompareArrowsIcon />}
            >
              {loading ? 'Comparing...' : 'Compare'}
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {result && (
        <Stack spacing={3}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={600} gutterBottom>
              AI Change Summary (For Human Review)
            </Typography>
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
              {result.summary}
            </Typography>
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={600} gutterBottom>
              Detected Text Differences ({result.total_changes})
            </Typography>
            <Stack spacing={2}>
              {result.changes.map((c, idx) => (
                <Paper key={idx} variant="outlined" sx={{ p: 2 }}>
                  <Chip
                    size="small"
                    label={c.change_type.toUpperCase()}
                    color={CHANGE_COLORS[c.change_type] || 'default'}
                    sx={{ mb: 1.5 }}
                  />
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                        PREVIOUS ({result.previous_version.version})
                      </Typography>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', mt: 0.5 }}>
                        {c.previous_text || '—'}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                        UPDATED ({result.updated_version.version})
                      </Typography>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', mt: 0.5 }}>
                        {c.updated_text || '—'}
                      </Typography>
                    </Grid>
                  </Grid>
                </Paper>
              ))}
            </Stack>
          </Paper>
        </Stack>
      )}
    </Box>
  );
}
