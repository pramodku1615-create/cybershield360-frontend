import { useState } from 'react';
import { Navigate, Link, useNavigate } from 'react-router-dom';
import { Alert, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import AuthLayout from '../../layouts/AuthLayout';
import PasswordField from '../../components/common/PasswordField';
import { useAuth } from '../../context/AuthContext';
import { apiError } from '../../api/authApi';
import { dashboardPath } from '../../utils/session';

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const form = useFormik({
    initialValues: { username: '', password: '' },
    validationSchema: Yup.object({ username: Yup.string().trim().required('Enter your username'), password: Yup.string().required('Enter your password') }),
    onSubmit: async values => {
      setError('');
      try {
        const account = await login({ username: values.username.trim(), password: values.password });
        toast.success('Welcome back!');
        navigate(dashboardPath(account.role), { replace: true });
      } catch (err) { setError(apiError(err)); }
    },
  });
  if (user) return <Navigate to={dashboardPath(user.role)} replace/>;
  return <AuthLayout title="Welcome back" subtitle="Sign in to your CyberShield360 workspace.">
    <Stack component="form" noValidate onSubmit={form.handleSubmit} spacing={2.4}>
      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      <TextField label="Username" autoComplete="username" {...form.getFieldProps('username')} error={Boolean(form.touched.username && form.errors.username)} helperText={form.touched.username && form.errors.username}/>
      <PasswordField label="Password" autoComplete="current-password" {...form.getFieldProps('password')} error={Boolean(form.touched.password && form.errors.password)} helperText={form.touched.password && form.errors.password}/>
      <Button type="submit" variant="contained" size="large" disabled={form.isSubmitting}>{form.isSubmitting ? <><CircularProgress size={18} color="inherit" sx={{ mr: 1 }}/>Signing in…</> : 'Sign in'}</Button>
      <Typography textAlign="center" color="text.secondary" variant="body2">New to CyberShield360? <Typography component={Link} to="/register" color="primary" fontWeight={700} variant="body2">Create account</Typography></Typography>
    </Stack>
  </AuthLayout>;
}
