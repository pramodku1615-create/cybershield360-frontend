import { Box, Container, Stack, Typography, Paper } from '@mui/material';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import Brand from '../components/common/Brand';
export default function AuthLayout({ children, title, subtitle }) {
  return <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
    <Box sx={{ display: { xs: 'none', md: 'flex' }, flexDirection: 'column', p: { md: 5, lg: 8 }, minHeight: '100vh', borderRight: 1, borderColor: 'divider', background: 'radial-gradient(ellipse at 25% 25%, #164047 0%, #102033 38%, #0b1324 78%)' }}>
      <Brand />
      <Box sx={{ my: 'auto', py: 6, maxWidth: 480 }}>
        <Box sx={{ display: 'grid', placeItems: 'center', width: 112, height: 112, mb: 4, border: '1px solid #366b74', borderRadius: 5, bgcolor: '#15363f' }}><ShieldOutlinedIcon sx={{ fontSize: 64, color: 'primary.main' }}/></Box>
        <Typography variant="h1" sx={{ fontSize: { md: '3rem', lg: '4.3rem' }, lineHeight: 1.04 }}>Stay aware.<br/>Stay protected.</Typography>
        <Typography color="text.secondary" sx={{ mt: 3, fontSize: 18, lineHeight: 1.7 }}>Your central workspace for cyber safety, account access and security awareness.</Typography>
        <Stack spacing={1.6} mt={4}>
          {['Role-based account access', 'Secure session management', 'Practical cyber safety guidance'].map(item => <Stack key={item} direction="row" alignItems="center" spacing={1.4}><CheckCircleOutlineOutlinedIcon color="primary" fontSize="small"/><Typography>{item}</Typography></Stack>)}
        </Stack>
      </Box>
      <Typography variant="body2" color="text.secondary">CyberShield360 · Digital security platform</Typography>
    </Box>
    <Container maxWidth="sm" sx={{ py: { xs: 4, md: 6 }, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 4 }}><Brand/></Box>
      <Paper variant="outlined" sx={{ p: { xs: 3, sm: 5 }, borderRadius: 4 }}>
        <Typography variant="h4" component="h1">{title}</Typography>
        <Typography color="text.secondary" sx={{ mt: 1, mb: 3.5 }}>{subtitle}</Typography>
        {children}
      </Paper>
    </Container>
  </Box>;
}
