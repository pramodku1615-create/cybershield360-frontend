import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Alert, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import AuthLayout from '../../layouts/AuthLayout';
import PasswordField from '../../components/common/PasswordField';
import { registerRequest, apiError } from '../../api/authApi';
import { useAuth } from '../../context/AuthContext';
import { dashboardPath } from '../../utils/session';

export default function Register() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const form = useFormik({
    initialValues: { fullName: '', username: '', email: '', password: '', confirmPassword: '' },
    validationSchema: Yup.object({
      fullName: Yup.string().trim().min(2, 'Enter at least 2 characters').max(100).required('Enter your full name'),
      username: Yup.string().trim().min(3, 'Use at least 3 characters').max(50).matches(/^[a-zA-Z0-9_.-]+$/, 'Use letters, numbers, dots, dashes or underscores').required('Enter a username'),
      email: Yup.string().trim().email('Enter a valid email').required('Enter your email'),
      password: Yup.string().min(8, 'Use at least 8 characters').required('Enter a password'),
      confirmPassword: Yup.string().oneOf([Yup.ref('password')], 'Passwords do not match').required('Confirm your password'),
    }),
    onSubmit: async values => {
      setError('');
      try {
        await registerRequest({ fullName: values.fullName.trim(), username: values.username.trim(), email: values.email.trim(), password: values.password });
        toast.success('Registration successful. Please sign in.');
        navigate('/login', { replace: true });
      } catch (err) { setError(apiError(err)); }
    },
  });
  if (user) return <Navigate to={dashboardPath(user.role)} replace/>;
  const props = name => ({ ...form.getFieldProps(name), error: Boolean(form.touched[name] && form.errors[name]), helperText: form.touched[name] && form.errors[name] });
  return <AuthLayout title="Create your account" subtitle="Join CyberShield360 to access your security workspace.">
    <Stack component="form" noValidate onSubmit={form.handleSubmit} spacing={2.1}>
      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      <TextField label="Full name" autoComplete="name" {...props('fullName')}/>
      <TextField label="Username" autoComplete="username" {...props('username')}/>
      <TextField label="Email address" type="email" autoComplete="email" {...props('email')}/>
      <PasswordField label="Password" autoComplete="new-password" {...props('password')}/>
      <PasswordField label="Confirm password" autoComplete="new-password" {...props('confirmPassword')}/>
      <Button type="submit" size="large" variant="contained" disabled={form.isSubmitting}>{form.isSubmitting ? <><CircularProgress size={18} color="inherit" sx={{ mr: 1 }}/>Creating account…</> : 'Create account'}</Button>
      <Typography color="text.secondary" textAlign="center" variant="body2">Already registered? <Typography component={Link} to="/login" color="primary" fontWeight={700} variant="body2">Sign in</Typography></Typography>
    </Stack>
  </AuthLayout>;
}
