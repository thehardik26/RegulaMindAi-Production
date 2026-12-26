import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Divider,
  Button,
  Stack,
  Avatar,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ChatIcon from '@mui/icons-material/Chat';
import DescriptionIcon from '@mui/icons-material/Description';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import Brightness4Icon from '@mui/icons-material/Brightness4';
import Brightness7Icon from '@mui/icons-material/Brightness7';
import LogoutIcon from '@mui/icons-material/Logout';
import { useDispatch, useSelector } from 'react-redux';
import { toggleThemeMode } from '../store/slices/uiSlice';
import { logout } from '../store/slices/authSlice';
import { ROUTES } from '../routes/routePaths';

const DRAWER_WIDTH = 240;

const ROLE_LABELS = {
  admin: 'Administrator',
  analyst: 'Compliance Analyst',
  viewer: 'Viewer',
};

function formatDisplayName(name) {
  if (!name) return '';
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const NAV_ITEMS = [
  { label: 'Dashboard', path: ROUTES.DASHBOARD, icon: <DashboardIcon /> },
  { label: 'AI Compliance Chat', path: ROUTES.CHAT, icon: <ChatIcon /> },
  { label: 'Document Library', path: ROUTES.DOCUMENTS, icon: <DescriptionIcon /> },
  { label: 'Regulatory Comparison', path: ROUTES.COMPARISON, icon: <CompareArrowsIcon /> },
  { label: 'Gap Analysis', path: ROUTES.GAP_ANALYSIS, icon: <FactCheckIcon /> },
  { label: 'Action Tracker', path: ROUTES.ACTIONS, icon: <AssignmentTurnedInIcon/> },
];

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const mode = useSelector((state) => state.ui.mode);
  const user = useSelector((state) => state.auth.user);

  const handleLogout = () => {
    dispatch(logout());
    navigate(ROUTES.LOGIN);
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={1}
        sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}
      >
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Box
              component="img"
              src="/favicon.svg"
              alt="RegulaMind AI logo"
              sx={{ width: 32, height: 32, borderRadius: 1.5 }}
            />
            <Typography variant="h6" fontWeight={700} color="primary">
              RegulaMind AI
            </Typography>
          </Stack>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <IconButton onClick={() => dispatch(toggleThemeMode())} color="inherit">
              {mode === 'dark' ? <Brightness7Icon /> : <Brightness4Icon />}
            </IconButton>

            {user && (
              <>
                <Divider orientation="vertical" flexItem sx={{ my: 1 }} />
                <Stack direction="row" spacing={1.25} alignItems="center" sx={{ px: 0.5 }}>
                  <Avatar
                    sx={{
                      width: 34,
                      height: 34,
                      bgcolor: 'primary.main',
                      color: 'primary.contrastText',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                    }}
                  >
                    {getInitials(user.full_name || user.email)}
                  </Avatar>
                  <Box
                    sx={{
                      display: { xs: 'none', sm: 'flex' },
                      flexDirection: 'column',
                      lineHeight: 1.2,
                    }}
                  >
                    <Typography
                      variant="body2"
                      fontWeight={600}
                      color="text.primary"
                      noWrap
                      sx={{ maxWidth: 180, lineHeight: 1.25 }}
                    >
                      {user.full_name ? formatDisplayName(user.full_name) : user.email}
                    </Typography>
                    {user.roles?.[0] && (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        noWrap
                        sx={{ lineHeight: 1.2 }}
                      >
                        {ROLE_LABELS[user.roles[0]] || formatDisplayName(user.roles[0])}
                      </Typography>
                    )}
                  </Box>
                </Stack>
              </>
            )}

            <Button
              size="small"
              variant="outlined"
              startIcon={<LogoutIcon />}
              onClick={handleLogout}
              sx={{ textTransform: 'none', fontWeight: 600, ml: 0.5 }}
            >
              Logout
            </Button>
          </Stack>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
        }}
      >
        <Toolbar />
        <Divider />
        <List sx={{ px: 1, pt: 1 }}>
          {NAV_ITEMS.map((item) => (
            <ListItemButton
              key={item.path}
              selected={location.pathname === item.path}
              onClick={() => navigate(item.path)}
              sx={{ borderRadius: 2, mb: 0.5 }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 3, bgcolor: 'background.default' }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
