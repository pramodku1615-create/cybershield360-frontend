import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#5eead4', contrastText: '#081b22' },
    secondary: { main: '#8da7fa' },
    background: { default: '#0b1324', paper: '#111d31' },
    text: { primary: '#ecf3fc', secondary: '#9aaac1' },
    divider: '#27364c',
    success: { main: '#6ee7b7' },
    error: { main: '#ff8c9b' },
    warning: { main: '#f5c46d' },
  },
  typography: {
    fontFamily: 'Inter, "Segoe UI", Roboto, Arial, sans-serif',
    h1: { fontWeight: 750, letterSpacing: '-0.045em' },
    h4: { fontWeight: 750, letterSpacing: '-0.035em' },
    h5: { fontWeight: 700, letterSpacing: '-0.025em' },
    h6: { fontWeight: 700 },
    button: { fontWeight: 700, textTransform: 'none' },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 42 } } },
    MuiCard: { defaultProps: { variant: 'outlined' } },
    MuiTextField: { defaultProps: { fullWidth: true, variant: 'outlined' } },
  },
});
export default theme;
