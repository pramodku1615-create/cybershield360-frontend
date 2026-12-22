import { Alert, Box, Button, Card, CardContent, Divider, Stack, Typography } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
export default function Account() {
  const { user, expiresAt, logout } = useAuth();
  const navigate = useNavigate();
  const fields = [
    ['Full name', user.fullName], ['Username', user.username], ['Email', user.email],
    ['Role', user.role], ['Session expiry', new Date(expiresAt).toLocaleString()],
  ];
  return <Stack spacing={3}>
    <Box><Typography variant="h4" component="h1">My account</Typography><Typography color="text.secondary" mt={.5}>Review the profile information supplied during sign-in.</Typography></Box>
    <Card><CardContent sx={{ p: 3 }}><Stack spacing={2} divider={<Divider/>}>
      {fields.map(([label, value]) => <Box key={label}><Typography variant="body2" color="text.secondary">{label}</Typography><Typography fontWeight={600} sx={{ overflowWrap: 'anywhere' }}>{value || 'Not provided by server'}</Typography></Box>)}
    </Stack></CardContent></Card>
    <Alert severity="info">Profile editing is not connected to a backend endpoint in this version.</Alert>
    <Button variant="outlined" sx={{ alignSelf: 'flex-start' }} onClick={() => { logout(); navigate('/login', { replace: true }); }}>Sign out</Button>
  </Stack>;
}
