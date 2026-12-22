import { Box, CircularProgress, Typography } from '@mui/material';
export default function LoadingScreen({ message = 'Loading CyberShield360…' }) {
  return <Box role="status" sx={{ minHeight: '65vh', display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 2 }}>
    <CircularProgress size={36} /><Typography color="text.secondary">{message}</Typography>
  </Box>;
}
