import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { ThemeProvider as MuiThemeProvider, createTheme, CssBaseline } from '@mui/material';

export default function ThemeProvider({ children }) {
  const mode = useSelector((state) => state.ui.mode);

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: { main: '#1E40AF' },
          secondary: { main: '#0F766E' },
          background: {
            default: mode === 'light' ? '#F4F6F8' : '#0B1120',
            paper: mode === 'light' ? '#FFFFFF' : '#111827',
          },
        },
        shape: { borderRadius: 10 },
      }),
    [mode]
  );

  return (
    <MuiThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </MuiThemeProvider>
  );
}
