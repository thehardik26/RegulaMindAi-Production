import { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  Box,
  Paper,
  Typography,
  TextField,
  MenuItem,
  Button,
  Alert,
  Link,
  CircularProgress,
} from '@mui/material';
import { registerUser } from '../../api/authApi';
import { setCredentials } from '../../store/slices/authSlice';
import { ROUTES } from '../../routes/routePaths';

function extractErrorMessage(err, fallback) {
  const detail = err.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => {
        const field = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : '';
        return field ? `${field}: ${item.msg}` : item.msg;
      })
      .join(' · ');
  }
  return fallback;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('analyst');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setLoading(true);
    try {
      const data = await registerUser({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      });
      dispatch(setCredentials(data));
      navigate(ROUTES.DASHBOARD);
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <Paper sx={{ p: 4, width: '100%', maxWidth: 420 }}>
        <Typography variant="h5" fontWeight={700} color="primary" gutterBottom>
          Create Account
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Register for RegulaMind AI compliance workspace.
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="Full Name"
            size="small"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="Email"
            type="email"
            size="small"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            label="Password"
            type="password"
            size="small"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            helperText="At least 8 characters (max 72 bytes)"
            slotProps={{ htmlInput: { minLength: 8, maxLength: 72 } }}
            required
            sx={{ mb: 2 }}
          />
          <TextField
            select
            fullWidth
            label="Role"
            size="small"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            helperText="New accounts start as Viewer until promoted by an admin"
            sx={{ mb: 3 }}
          >
            <MenuItem value="analyst">Compliance Analyst</MenuItem>
            <MenuItem value="viewer">Viewer</MenuItem>
          </TextField>
          <Button
            type="submit"
            fullWidth
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
          >
            {loading ? 'Creating account...' : 'Register'}
          </Button>
        </Box>

        <Typography variant="body2" align="center" sx={{ mt: 2 }}>
          Already have an account?{' '}
          <Link component={RouterLink} to={ROUTES.LOGIN}>
            Sign In
          </Link>
        </Typography>
      </Paper>
    </Box>
  );
}
