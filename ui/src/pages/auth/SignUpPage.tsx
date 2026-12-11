import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, CircleAlert, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Field } from '../../components/ui/Field';
import { cls } from '../../components/ui/styles';

export const SignUpPage: React.FC = () => {
  const { checkEmailDomainForSignup, registerUser, notify } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [terms, setTerms] = useState(false);
  const [human, setHuman] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const emailCheck = useMemo(
    () => (email.includes('@') && email.split('@')[1]?.includes('.') ? checkEmailDomainForSignup(email) : null),
    [email, checkEmailDomainForSignup]
  );

  const rules = [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'One uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'One number', ok: /[0-9]/.test(password) },
  ];
  const passwordsMatch = confirmPassword.length > 0 && confirmPassword === password;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setError(null);

    if (!fullName.trim()) return setError('Enter your full name.');
    if (!emailCheck) return setError('Enter a valid work email address.');
    if (!emailCheck.allowed) return setError(emailCheck.reason);
    if (!rules.every((r) => r.ok)) return setError('Choose a password that meets all requirements.');
    if (!passwordsMatch) return setError('Passwords do not match.');
    if (!terms) return setError('Accept the terms to continue.');
    if (!human) return setError('Complete the verification check to continue.');

    const normalizedEmail = email.trim().toLowerCase();
    const { token } = registerUser({ fullName: fullName.trim(), email: normalizedEmail, companyName: companyName.trim() });
    notify('success', 'Account created. Confirm your email to continue.');
    navigate(`/auth/verify-email?email=${encodeURIComponent(normalizedEmail)}&token=${encodeURIComponent(token)}`);
  };

  return (
    <div>
      <h1 className="text-[24px] font-semibold tracking-tight text-ink">Sign up</h1>
      <p className="mt-1.5 text-[14px] text-ink-3">
        Use your work email. Personal email providers are not accepted.
      </p>

      {error && (
        <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-md border border-fail/20 bg-fail-soft px-3.5 py-3 text-[13px] text-fail">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
        <Field label="Full name" htmlFor="fullName">
          <input
            id="fullName"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={cls.input}
          />
        </Field>

        <Field
          label="Work email"
          htmlFor="email"
          error={touched && emailCheck && !emailCheck.allowed ? emailCheck.reason : null}
          hint={
            emailCheck?.allowed
              ? emailCheck.isNewDomain
                ? `New domain ${emailCheck.domain}. It will use the standard access policy.`
                : `Domain ${emailCheck.domain} is approved.`
              : undefined
          }
        >
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            className={cls.input}
          />
        </Field>

        <Field label="Company" htmlFor="company" hint="Optional">
          <input
            id="company"
            autoComplete="organization"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className={cls.input}
          />
        </Field>

        <Field label="Password" htmlFor="password">
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${cls.input} pr-10`}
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
          <ul className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
            {rules.map((r) => (
              <li key={r.label} className={`flex items-center gap-1.5 text-[12px] ${r.ok ? 'text-pass' : 'text-ink-3'}`}>
                <Check className={`h-3.5 w-3.5 ${r.ok ? 'opacity-100' : 'opacity-30'}`} />
                {r.label}
              </li>
            ))}
          </ul>
        </Field>

        <Field label="Confirm password" htmlFor="confirmPassword" error={touched && confirmPassword && !passwordsMatch ? 'Passwords do not match.' : null}>
          <input
            id="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={cls.input}
          />
        </Field>

        <div className="space-y-3 rounded-md border border-line bg-canvas/60 p-4">
          <label className="flex cursor-pointer items-start gap-3 text-[13px] text-ink-2">
            <input
              type="checkbox"
              checked={human}
              onChange={(e) => setHuman(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-line-strong accent-accent"
            />
            <span>I am not a robot</span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 text-[13px] text-ink-2">
            <input
              type="checkbox"
              checked={terms}
              onChange={(e) => setTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-line-strong accent-accent"
            />
            <span>
              I accept the terms of use. Uploaded PDF drawings are not stored after processing — only the generated QC report is retained (30 days by default).
            </span>
          </label>
        </div>

        <button type="submit" className={`${cls.btnPrimary} h-10 w-full text-[14px]`}>
          Sign up
        </button>
      </form>

      <p className="mt-8 border-t border-line pt-6 text-center text-[13px] text-ink-3">
        Already have an account?{' '}
        <Link to="/auth/signin" className="font-medium text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
};
