import { Box, Stack, Typography } from '@mui/material';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
export default function Brand() {
  return <Stack direction="row" spacing={1.2} alignItems="center">
    <Box sx={{ width: 40, height: 40, borderRadius: 2.5, bgcolor: '#123c44', color: 'primary.main', display: 'grid', placeItems: 'center' }}>
      <AdminPanelSettingsOutlinedIcon fontSize="medium" />
    </Box>
    <Typography fontSize={20} fontWeight={800} letterSpacing="-0.06em">CyberShield<Box component="span" sx={{ color: 'primary.main' }}>360</Box></Typography>
  </Stack>;
}
