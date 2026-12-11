import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Mail } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cls } from '../../components/ui/styles';

const MAX_RESENDS_PER_HOUR = 3;

export const VerifyEmailPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const email = params.get('email') ?? '';
  const { verifyUserEmail, platformSettings, notify, users } = useApp();

  const [confirmed, setConfirmed] = useState(() => users.some((u) => u.email === email && u.status !== 'PENDING_EMAIL'));
  const [resends, setResends] = useState(0);

  const handleConfirm = () => {
    verifyUserEmail(email);
    setConfirmed(true);
  };

  const handleResend = () => {
    if (resends >= MAX_RESENDS_PER_HOUR) {
      notify('error', 'You have reached the limit of 3 verification emails per hour. Try again later.');
      return;
    }
    setResends((n) => n + 1);
    notify('info', `A new confirmation link was sent to ${email}.`);
  };

  if (confirmed) {
    return (
      <div>
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-pass-soft text-pass">
          <CheckCircle2 className="h-5 w-5" />
        </div>
        <h1 className="mt-5 text-[24px] font-semibold tracking-tight text-ink">Email confirmed</h1>
        <p className="mt-2 text-[14px] leading-6 text-ink-3">
          <span className="font-medium text-ink-2">{email}</span> is confirmed. Your request is now waiting for
          administrator approval.
        </p>

        <div className="mt-6 rounded-md border border-line bg-canvas/60 p-4 text-[13px] text-ink-3">
          {platformSettings.adminNotificationMode === 'INSTANT'
            ? 'Your administrator has been notified and will review your request shortly.'
            : 'Your administrator receives a daily summary of new requests.'}{' '}
          You will receive an email when your access is approved.
        </div>

        <Link to="/auth/signin" className={`${cls.btnPrimary} mt-8 h-10 w-full text-[14px]`}>
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Mail className="h-5 w-5" />
      </div>
      <h1 className="mt-5 text-[24px] font-semibold tracking-tight text-ink">Confirm your email</h1>
      <p className="mt-2 text-[14px] leading-6 text-ink-3">
        Confirm <span className="font-medium text-ink-2">{email || 'your work email'}</span> to send your request to an
        administrator. The link expires in {platformSettings.verificationLinkHours} hours.
      </p>

      <button
        type="button"
        onClick={handleConfirm}
        disabled={!email}
        className={`${cls.btnPrimary} mt-8 h-10 w-full text-[14px]`}
      >
        Confirm email address
      </button>

      <div className="mt-6 flex items-center justify-between text-[13px]">
        <button
          type="button"
          onClick={handleResend}
          className="font-medium text-accent hover:underline"
        >
          Resend email
        </button>
        <span className="text-ink-4">
          {MAX_RESENDS_PER_HOUR - resends} of {MAX_RESENDS_PER_HOUR} resends left this hour
        </span>
      </div>

      <p className="mt-8 border-t border-line pt-6 text-center text-[13px] text-ink-3">
        Wrong address?{' '}
        <button type="button" onClick={() => navigate('/auth/signup')} className="font-medium text-accent hover:underline">
          Start again
        </button>
      </p>
    </div>
  );
};
