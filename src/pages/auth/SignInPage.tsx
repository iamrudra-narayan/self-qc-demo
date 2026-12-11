import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Field } from '../../components/ui/Field';
import { cls } from '../../components/ui/styles';

const MOCK_PASSWORD = 'Demo@1234';

export const SignInPage: React.FC = () => {
  const { users, setCurrentUserById, addAuditLog, notify, platformSettings } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [failedCount, setFailedCount] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<{ title: string; body?: string; tone: 'error' | 'info' } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!lockedUntil) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= lockedUntil) {
        setLockedUntil(null);
        setFailedCount(0);
        window.clearInterval(timer);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockedUntil]);

  const isLocked = lockedUntil !== null && now < lockedUntil;
  const remainingSeconds = isLocked && lockedUntil ? Math.ceil((lockedUntil - now) / 1000) : 0;
  const remainingLabel = `${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, '0')}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;
    setError(null);
    setSubmitting(true);

    window.setTimeout(() => {
      setSubmitting(false);
      const user = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());

      if (!user || password !== MOCK_PASSWORD) {
        const next = failedCount + 1;
        setFailedCount(next);
        if (next >= platformSettings.maxFailedLogins) {
          setLockedUntil(Date.now() + platformSettings.lockoutMinutes * 60_000);
          setNow(Date.now());
          setError({
            tone: 'error',
            title: 'Account temporarily locked',
            body: `Too many failed attempts. Try again in ${platformSettings.lockoutMinutes} minutes.`,
          });
        } else {
          setError({
            tone: 'error',
            title: 'Email or password is incorrect',
            body: `${platformSettings.maxFailedLogins - next} attempt(s) remaining before a temporary lock.`,
          });
        }
        return;
      }

      if (user.status === 'PENDING_EMAIL') {
        setError({
          tone: 'info',
          title: 'Confirm your email first',
          body: 'Open the confirmation link we sent you. It is valid for 24 hours.',
        });
        return;
      }
      if (user.status === 'PENDING_APPROVAL') {
        setError({
          tone: 'info',
          title: 'Your request is awaiting approval',
          body: 'An administrator will review your access. You will receive an email once approved.',
        });
        return;
      }
      if (user.status === 'REJECTED') {
        setError({
          tone: 'error',
          title: 'Access request not approved',
          body: user.rejectionReason || `Contact ${user.domain} administrators or your account manager.`,
        });
        return;
      }
      if (user.status === 'SUSPENDED') {
        setError({
          tone: 'error',
          title: 'Account suspended',
          body: 'Your access has been suspended. Contact your administrator to restore it.',
        });
        return;
      }

      setFailedCount(0);
      setCurrentUserById(user.id);
      addAuditLog('USER_LOGIN', 'auth', user.id, undefined, 'Session started');
      notify('success', `Welcome back, ${user.fullName.split(' ')[0]}.`);
      navigate(user.role === 'SUPER_ADMIN' ? '/admin/dashboard' : '/app/dashboard', { replace: true });
    }, 350);
  };

  return (
    <div>
      <h1 className="text-[24px] font-semibold tracking-tight text-ink">Sign in</h1>
      <p className="mt-1.5 text-[14px] text-ink-3">Use your approved work email to continue.</p>

      {error && (
        <div
          role="alert"
          className={`mt-6 flex items-start gap-2.5 rounded-md border px-3.5 py-3 text-[13px] ${
            error.tone === 'error' ? 'border-fail/20 bg-fail-soft text-fail' : 'border-accent/20 bg-accent-soft text-accent'
          }`}
        >
          {error.tone === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <div>
            <div className="font-semibold">{error.title}</div>
            {error.body && <div className="mt-0.5 text-ink-2">{error.body}</div>}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
        <Field label="Work email" htmlFor="email">
          <input
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            className={cls.input}
            required
            disabled={isLocked}
          />
        </Field>

        <Field label="Password" htmlFor="password">
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${cls.input} pr-10`}
              required
              disabled={isLocked}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-3 hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div className="mt-2 text-right">
            <Link to="/auth/forgot-password" className="text-[12px] font-medium text-accent hover:underline">
              Forgot password?
            </Link>
          </div>
        </Field>

        {isLocked && (
          <p className="text-[12px] text-ink-3">
            Sign-in is paused for <span className="font-mono text-ink-2">{remainingLabel}</span>.
          </p>
        )}

        <button
          type="submit"
          disabled={isLocked || submitting || !email || !password}
          className={`${cls.btnPrimary} h-10 w-full text-[14px]`}
        >
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="mt-8 border-t border-line pt-6 text-center text-[13px] text-ink-3">
        New to the portal?{' '}
        <Link to="/auth/signup" className="font-medium text-accent hover:underline">
          Request access
        </Link>
      </p>
    </div>
  );
};
