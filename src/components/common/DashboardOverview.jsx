import { Box, Card, CardContent, Chip, Divider, Stack, Typography, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import { useAuth } from '../../context/AuthContext';

export default function DashboardOverview({ description, topics, resourcesTitle = 'Security essentials' }) {
  const { user, expiresAt } = useAuth();
  const name = user.fullName || user.username || 'there';
  const accountPath = '/' + user.role.toLowerCase() + '/account';
  const metrics = [
    { label: 'Account role', value: user.role, Icon: PersonOutlineIcon },
    { label: 'Session state', value: 'Active', Icon: ShieldOutlinedIcon },
    { label: 'Session expires', value: new Date(expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), Icon: AccessTimeOutlinedIcon },
  ];
  return <Stack spacing={3}>
    <Box><Typography variant="h4" component="h1">Overview</Typography><Typography color="text.secondary" mt={.7}>{description}</Typography></Box>
    <Card sx={{ background: 'linear-gradient(110deg, #153c45, #15263d 65%, #111d31)', borderColor: '#35636a' }}>
      <CardContent sx={{ p: { xs: 3, md: 4 }, '&:last-child': { pb: { xs: 3, md: 4 } } }}>
        <Stack direction="row" alignItems="center" gap={2} justifyContent="space-between">
          <Box sx={{ minWidth: 0 }}>
            <Chip label={user.role + ' access'} size="small" color="primary" variant="outlined" sx={{ mb: 2 }}/>
            <Typography variant="h4" sx={{ overflowWrap: 'anywhere' }}>Welcome, {name}</Typography>
            <Typography color="text.secondary" mt={1.2}>Your session is active. Explore your workspace and review your account information.</Typography>
            <Button component={Link} to={accountPath} variant="contained" sx={{ mt: 3 }}>View my account</Button>
          </Box>
          <ShieldOutlinedIcon sx={{ fontSize: 116, color: 'primary.main', opacity: .45, display: { xs: 'none', sm: 'block' } }}/>
        </Stack>
      </CardContent>
    </Card>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2 }}>
      {metrics.map(({ label, value, Icon }) => <Card key={label}><CardContent><Stack direction="row" justifyContent="space-between" alignItems="center"><Typography color="text.secondary" variant="body2">{label}</Typography><Icon color="primary" fontSize="small"/></Stack><Typography variant="h5" mt={1.5}>{value}</Typography></CardContent></Card>)}
    </Box>
    <Box><Typography variant="h6" mb={1.5}>{resourcesTitle}</Typography>
      <Card><Stack divider={<Divider/>}>
        {topics.map(({ title, description, Icon }) => <Stack key={title} direction="row" alignItems="flex-start" spacing={2} sx={{ p: 2.5 }}>
          <Box sx={{ p: 1, borderRadius: 2, bgcolor: '#1b3444', color: 'primary.main', display: 'flex' }}><Icon fontSize="small"/></Box>
          <Box><Typography fontWeight={700}>{title}</Typography><Typography color="text.secondary" variant="body2" mt={.5}>{description}</Typography></Box>
        </Stack>)}
      </Stack></Card>
    </Box>
  </Stack>;
}
