import React, { useState } from 'react';
import { Check, Lock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Field } from '../../components/ui/Field';
import { StatusPill } from '../../components/ui/StatusPill';
import { Tabs } from '../../components/ui/Tabs';
import { cls } from '../../components/ui/styles';
import { formatDate, initials } from '../../lib/format';

type ProfileTab = 'info' | 'password';

const PASSWORD_RULES = [
  { id: 'len', label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { id: 'case', label: 'Upper and lower case letters', test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { id: 'num', label: 'At least one number', test: (p: string) => /\d/.test(p) },
  { id: 'sym', label: 'At least one symbol', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

export const UserProfilePage: React.FC = () => {
  const { currentUser, updateCurrentUserProfile, addAuditLog, notify } = useApp();
  const [tab, setTab] = useState<ProfileTab>('info');

  const [fullName, setFullName] = useState(currentUser.fullName);
  const [companyName, setCompanyName] = useState(currentUser.companyName);
  const [designation, setDesignation] = useState(currentUser.designation ?? '');
  const [phone, setPhone] = useState(currentUser.phone ?? '');
  const profileDirty =
    fullName !== currentUser.fullName ||
    companyName !== currentUser.companyName ||
    designation !== (currentUser.designation ?? '') ||
    phone !== (currentUser.phone ?? '');

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !companyName.trim()) {
      notify('error', 'Full name and company are required.');
      return;
    }
    updateCurrentUserProfile({
      fullName: fullName.trim(),
      companyName: companyName.trim(),
      designation: designation.trim(),
      phone: phone.trim(),
    });
  };

  const changePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (current !== 'Demo@1234') {
      setPwError('Current password is incorrect.');
      return;
    }
    const failing = PASSWORD_RULES.find((r) => !r.test(next));
    if (failing) {
      setPwError(`New password: ${failing.label.toLowerCase()}.`);
      return;
    }
    if (next !== confirm) {
      setPwError('The new passwords do not match.');
      return;
    }
    if (next === current) {
      setPwError('Choose a password you have not used before.');
      return;
    }
    setPwError(null);
    addAuditLog('PASSWORD_CHANGED', 'users', currentUser.email, undefined, 'Changed from profile');
    notify('success', 'Password changed successfully.');
    setCurrent('');
    setNext('');
    setConfirm('');
  };

  return (
    <div>
      <PageHeader breadcrumb="Account" title="Profile & security" description="Manage your personal information and sign-in password." />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className={`${cls.card} self-start`}>
          <div className="border-b border-line px-5 pt-2">
            <Tabs
              label="Profile sections"
              value={tab}
              onChange={setTab}
              items={[
                { key: 'info', label: 'Personal information' },
                { key: 'password', label: 'Change password' },
              ]}
            />
          </div>

          {tab === 'info' ? (
            <form onSubmit={saveProfile}>
              <div className="grid gap-5 p-5 md:grid-cols-2">
                <Field label="Full name" htmlFor="pf-name">
                  <input id="pf-name" className={cls.input} value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </Field>
                <Field label="Work email" htmlFor="pf-email" hint="Email is your sign-in ID and cannot be changed.">
                  <div className="relative">
                    <input id="pf-email" className={`${cls.input} bg-canvas text-ink-3`} value={currentUser.email} readOnly />
                    <Lock className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-4" />
                  </div>
                </Field>
                <Field label="Company" htmlFor="pf-company">
                  <input id="pf-company" className={cls.input} value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                </Field>
                <Field label="Designation" htmlFor="pf-role">
                  <input
                    id="pf-role"
                    className={cls.input}
                    value={designation}
                    placeholder="e.g. Senior CAD Engineer"
                    onChange={(e) => setDesignation(e.target.value)}
                  />
                </Field>
                <Field label="Phone" htmlFor="pf-phone" hint="Optional">
                  <input id="pf-phone" className={cls.input} value={phone} placeholder="+91 98xxx xxxxx" onChange={(e) => setPhone(e.target.value)} />
                </Field>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line bg-canvas/30 px-5 py-3.5">
                <span className="text-[12px] text-ink-3">{profileDirty ? 'You have unsaved changes.' : 'All changes saved.'}</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={cls.btnSecondary}
                    disabled={!profileDirty}
                    onClick={() => {
                      setFullName(currentUser.fullName);
                      setCompanyName(currentUser.companyName);
                      setDesignation(currentUser.designation ?? '');
                      setPhone(currentUser.phone ?? '');
                    }}
                  >
                    Discard
                  </button>
                  <button type="submit" className={cls.btnPrimary} disabled={!profileDirty}>
                    Save changes
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={changePassword}>
              <div className="grid gap-5 p-5 md:grid-cols-2">
                <div className="md:col-span-2">
                  <Field label="Current password" htmlFor="pw-current">
                    <input
                      id="pw-current"
                      type="password"
                      autoComplete="current-password"
                      className={cls.input}
                      value={current}
                      onChange={(e) => setCurrent(e.target.value)}
                    />
                  </Field>
                </div>
                <Field label="New password" htmlFor="pw-new">
                  <input
                    id="pw-new"
                    type="password"
                    autoComplete="new-password"
                    className={cls.input}
                    value={next}
                    onChange={(e) => setNext(e.target.value)}
                  />
                </Field>
                <Field label="Confirm new password" htmlFor="pw-confirm">
                  <input
                    id="pw-confirm"
                    type="password"
                    autoComplete="new-password"
                    className={cls.input}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </Field>
                <ul className="grid gap-2 md:col-span-2 md:grid-cols-2">
                  {PASSWORD_RULES.map((r) => {
                    const ok = r.test(next);
                    return (
                      <li key={r.id} className={`flex items-center gap-2 text-[12px] ${ok ? 'text-pass' : 'text-ink-3'}`}>
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                            ok ? 'border-pass bg-pass text-white' : 'border-line-strong'
                          }`}
                        >
                          {ok && <Check className="h-2.5 w-2.5" />}
                        </span>
                        {r.label}
                      </li>
                    );
                  })}
                </ul>
                {pwError && (
                  <p role="alert" className="text-[13px] text-fail md:col-span-2">
                    {pwError}
                  </p>
                )}
              </div>
              <div className="flex justify-end border-t border-line bg-canvas/30 px-5 py-3.5">
                <button type="submit" className={cls.btnPrimary} disabled={!current || !next || !confirm}>
                  Update password
                </button>
              </div>
            </form>
          )}
        </section>

        <aside className="self-start">
          <section className={`${cls.card} p-5`}>
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[15px] font-semibold text-accent">
                {initials(currentUser.fullName)}
              </div>
              <div className="min-w-0">
                <div className="truncate text-[14px] font-semibold text-ink">{currentUser.fullName}</div>
                <div className="truncate text-[12px] text-ink-3">{currentUser.email}</div>
              </div>
            </div>
            <dl className="mt-5 divide-y divide-line text-[13px]">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-3">Status</dt>
                <dd>
                  <StatusPill value={currentUser.status} />
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-3">Domain</dt>
                <dd className="font-mono text-ink">{currentUser.domain}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-3">Member since</dt>
                <dd className="text-ink">{formatDate(currentUser.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-ink-3">Approved by</dt>
                <dd className="text-ink">{currentUser.approvedBy ?? '—'}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
};
