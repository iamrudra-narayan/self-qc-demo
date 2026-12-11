import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Field } from '../../components/ui/Field';
import { cls } from '../../components/ui/styles';

const DEMO_OTP = '739204';
const OTP_SECONDS = 600;

type Step = 'email' | 'otp' | 'password' | 'done';

const STEP_ORDER: Step[] = ['email', 'otp', 'password'];

export const ForgotPasswordPage: React.FC = () => {
  const { notify } = useApp();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(OTP_SECONDS);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (step !== 'otp' || secondsLeft <= 0) return;
    const t = window.setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearInterval(t);
  }, [step, secondsLeft]);

  const mmss = `${String(Math.floor(Math.max(secondsLeft, 0) / 60)).padStart(2, '0')}:${String(Math.max(secondsLeft, 0) % 60).padStart(2, '0')}`;
  const stepIndex = STEP_ORDER.indexOf(step === 'done' ? 'password' : step);

  const sendCode = () => {
    setSecondsLeft(OTP_SECONDS);
    setOtp('');
    notify('info', `If ${email} is registered, a 6-digit code has been sent.`);
  };

  const handleEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.includes('@')) return setError('Enter the work email on your account.');
    sendCode();
    setStep('otp');
  };

  const handleOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (secondsLeft <= 0) return setError('This code has expired. Request a new one.');
    if (otp.trim() !== DEMO_OTP) return setError('The code is incorrect. Check the email and try again.');
    setStep('password');
  };

  const handlePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      return setError('Use at least 8 characters with one uppercase letter and one number.');
    }
    if (password !== confirm) return setError('The passwords do not match.');
    notify('success', 'Password updated. Sign in with your new password.');
    setStep('done');
  };

  if (step === 'done') {
    return (
      <div>
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-pass-soft text-pass">
          <CheckCircle2 className="h-5 w-5" />
        </div>
        <h1 className="mt-5 text-[24px] font-semibold tracking-tight text-ink">Password updated</h1>
        <p className="mt-2 text-[14px] leading-6 text-ink-3">
          All other sessions have been signed out for your security.
        </p>
        <button
          type="button"
          onClick={() => navigate('/auth/signin')}
          className={`${cls.btnPrimary} mt-8 h-10 w-full text-[14px]`}
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex gap-1.5" aria-label={`Step ${stepIndex + 1} of 3`}>
        {STEP_ORDER.map((s, i) => (
          <span key={s} className={`h-1 flex-1 rounded-full ${i <= stepIndex ? 'bg-accent' : 'bg-line'}`} />
        ))}
      </div>

      <h1 className="text-[24px] font-semibold tracking-tight text-ink">
        {step === 'email' ? 'Reset your password' : step === 'otp' ? 'Enter the code' : 'Choose a new password'}
      </h1>
      <p className="mt-1.5 text-[14px] text-ink-3">
        {step === 'email' && 'We will email a 6-digit code to your work address.'}
        {step === 'otp' && `Enter the code sent to ${email}.`}
        {step === 'password' && 'Use at least 8 characters, with one uppercase letter and one number.'}
      </p>

      {error && (
        <div role="alert" className="mt-5 rounded-md border border-fail/20 bg-fail-soft px-3.5 py-3 text-[13px] text-fail">
          {error}
        </div>
      )}

      {step === 'email' && (
        <form onSubmit={handleEmail} className="mt-7 space-y-5" noValidate>
          <Field label="Work email" htmlFor="email">
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={cls.input} />
          </Field>
          <button type="submit" className={`${cls.btnPrimary} h-10 w-full text-[14px]`}>
            Send code
          </button>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={handleOtp} className="mt-7 space-y-5" noValidate>
          <Field label="6-digit code" htmlFor="otp" hint={secondsLeft > 0 ? `Expires in ${mmss}` : 'Code expired'}>
            <input
              id="otp"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              className={`${cls.input} text-center font-mono text-[18px] tracking-[0.5em]`}
            />
          </Field>
          <button type="submit" disabled={otp.length !== 6} className={`${cls.btnPrimary} h-10 w-full text-[14px]`}>
            Verify code
          </button>
          <button type="button" onClick={sendCode} className="w-full text-center text-[13px] font-medium text-accent hover:underline">
            Send a new code
          </button>
        </form>
      )}

      {step === 'password' && (
        <form onSubmit={handlePassword} className="mt-7 space-y-5" noValidate>
          <Field label="New password" htmlFor="newPassword">
            <input id="newPassword" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={cls.input} />
          </Field>
          <Field label="Confirm new password" htmlFor="confirmPassword">
            <input id="confirmPassword" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={cls.input} />
          </Field>
          <button type="submit" className={`${cls.btnPrimary} h-10 w-full text-[14px]`}>
            Update password
          </button>
        </form>
      )}

      <p className="mt-8 border-t border-line pt-6 text-center text-[13px] text-ink-3">
        Remembered it?{' '}
        <Link to="/auth/signin" className="font-medium text-accent hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
};
