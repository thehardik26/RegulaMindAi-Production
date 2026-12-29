import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  MenuItem,
  Select,
  Alert,
  CircularProgress,
} from '@mui/material';
import { listActions, updateActionStatus } from '../../api/complianceActionsApi';

const STATUS_COLORS = {
  open: 'warning',
  in_progress: 'info',
  resolved: 'success',
};

export default function ActionTrackerPage() {
  const canEdit = useSelector((state) =>
    state.auth.user?.roles?.some((r) => r === 'analyst' || r === 'admin')
  );
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    listActions()
      .then((data) => {
        if (active) setActions(data);
      })
      .catch(() => {
        if (active) setError('Failed to load compliance actions.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleStatusChange = async (actionId, newStatus) => {
    try {
      await updateActionStatus(actionId, newStatus);
      setActions((prev) =>
        prev.map((a) => (a.id === actionId ? { ...a, status: newStatus } : a))
      );
    } catch {
      setError('Failed to update task status.');
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Compliance Action Tracker
      </Typography>

      {!canEdit && (
        <Alert severity="info" sx={{ mb: 2 }}>
          You are signed in as a Viewer (read-only). Updating action status requires an Analyst or Admin role.
        </Alert>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 2 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Task</TableCell>
                <TableCell>Gap ID</TableCell>
                <TableCell>Due Date</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Update</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {actions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                    No remediation actions created yet.
                  </TableCell>
                </TableRow>
              ) : (
                actions.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {a.title}
                      </Typography>
                      {a.description && (
                        <Typography variant="caption" color="text.secondary">
                          {a.description}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>#{a.gap_id}</TableCell>
                    <TableCell>{a.due_date || '—'}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={a.status.replace('_', ' ').toUpperCase()}
                        color={STATUS_COLORS[a.status] || 'default'}
                      />
                    </TableCell>
                    <TableCell>
                      <Select
                        size="small"
                        value={a.status}
                        disabled={!canEdit}
                        onChange={(e) => handleStatusChange(a.id, e.target.value)}
                      >
                        <MenuItem value="open">Open</MenuItem>
                        <MenuItem value="in_progress">In Progress</MenuItem>
                        <MenuItem value="resolved">Resolved</MenuItem>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Paper>
    </Box>
  );
}
