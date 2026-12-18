import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation } from 'react-router-dom';
import { Button } from '../../components/Button';
import { FormPassword, FormText } from '../../components/FormFields';
import { SidebarIcon } from '../../components/SidebarIcon';
import { Alert } from '../../components/States';
import { toast } from '../../components/ToastNotification';
import { APP_NAME } from '../../constants';
import { useAppDispatch, useAppSelector } from '../../store';
import { login } from '../../store/slices/authSlice';
import { loginSchema } from '../../validation/schemas';

const FEATURES = [
  ['ticket', 'Track Tickets', 'Stay organized'],
  ['clock', 'Manage Workload', 'Be productive'],
  ['chart', 'View Reports', 'Get insights'],
];

const LoginIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M10 8l4 4-4 4M14 12H4" />
  </svg>
);

/** Decorative label row; the real, screen-reader label stays on the input and is only hidden visually. */
const LoginLabel = ({ icon, children }) => (
  <div className="login-label" aria-hidden="true"><SidebarIcon name={icon} size={16} />{children}</div>
);

export function LoginPage() {
  const status = useAppSelector((s) => s.auth.status);
  const from = useLocation().state?.from;
  const dispatch = useAppDispatch();
  const [error, setError] = useState(null);
  const [help, setHelp] = useState(false);
  const { control, handleSubmit, resetField, formState: { isSubmitting } } =
    useForm({ resolver: zodResolver(loginSchema), defaultValues: { username: '', password: '' } });

  if (status === 'authenticated') return <Navigate to={from ?? '/'} replace />;

  const submit = handleSubmit(async (values) => {
    setError(null);
    const result = await dispatch(login(values));
    if (login.rejected.match(result)) {
      setError(String(result.payload));
      toast.error('Sign in failed');
      resetField('password');
    } else {
      toast.success(`Welcome, ${result.payload.me.fullName}`);
    }
  });

  return (
    <div className="login-page">
      <svg className="login-waves" viewBox="0 0 1672 941" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="login-red" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e11d3a" /><stop offset="0.55" stopColor="#c8102e" /><stop offset="1" stopColor="#8e0a20" />
          </linearGradient>
        </defs>
        <path d="M0 0 H930 C850 210 930 420 1010 590 C1075 735 1070 850 1000 941 H0 Z" fill="#f3b9c0" opacity="0.55" />
        <path d="M0 0 H880 C800 210 880 420 960 590 C1025 735 1020 850 950 941 H0 Z" fill="url(#login-red)" />
        <path d="M0 620 C220 640 420 760 560 941 H0 Z" fill="#fff" opacity="0.06" />
        <path d="M1672 560 C1500 640 1380 780 1340 941 H1672 Z" fill="#c8102e" opacity="0.08" />
        <path d="M1672 700 C1570 750 1500 840 1480 941 H1672 Z" fill="#c8102e" opacity="0.1" />
      </svg>
      <section className="login-left">
        <div className="login-logo">
          <span className="login-logo-mark" aria-hidden="true">SD</span>
          <i className="login-logo-divider" aria-hidden="true" />
          <strong>{APP_NAME}</strong>
        </div>
        <div className="login-message">
          <h2>One place to manage every <span>incident, problem</span> and <span>enhancement.</span></h2>
          <i className="login-accent" aria-hidden="true" />
          <p>Track tickets from creation to resolution, assign work and log time against each ticket, and get detailed reports.</p>
          <div className="login-features">
            {FEATURES.map(([icon, title, text]) => (
              <div key={title} className="login-feature">
                <span className="login-feature-icon"><SidebarIcon name={icon} size={22} /></span>
                <strong>{title}</strong>
                <small>{text}</small>
              </div>
            ))}
          </div>
        </div>
        <small className="login-copy">© {new Date().getFullYear()} Sconex</small>
      </section>

      <main className="login-right">
        <i className="login-dots" aria-hidden="true" />
        <p className="login-slogan">Smart Support. Faster Resolution.</p>
        <form className="login-card" onSubmit={submit} noValidate>
          <div className="login-head">
            <span className="login-card-mark" aria-hidden="true">SD</span>
            <h1>{APP_NAME}</h1>
            <p>Sign in to continue</p>
            <i className="login-rule" aria-hidden="true" />
          </div>
          {error && <Alert type="error">{error}</Alert>}
          <div className="login-input">
            <LoginLabel icon="user">UserName</LoginLabel>
            <span className="login-input-icon"><SidebarIcon name="user" size={18} /></span>
            <FormText control={control} name="username" label="UserName" placeholder="Enter your username" autoComplete="username" autoFocus />
          </div>
          <div className="login-input">
            <LoginLabel icon="lock">Password</LoginLabel>
            <span className="login-input-icon"><SidebarIcon name="lock" size={18} /></span>
            <FormPassword control={control} name="password" label="Password" placeholder="Enter your password" autoComplete="current-password" />
          </div>
          <Button type="submit" variant="primary" className="login-submit" disabled={isSubmitting}>
            {isSubmitting ? <span className="spinner" aria-hidden="true" /> : <LoginIcon />}
            {isSubmitting ? 'Signing in…' : 'Login'}
          </Button>
          {help && <p className="login-help-note">Please contact your system administrator to get help with your account.</p>}
        </form>
      </main>
    </div>
  );
}
