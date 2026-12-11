import React from 'react';

interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}

export const Field: React.FC<FieldProps> = ({ label, htmlFor, hint, error, children }) => (
  <div className="min-w-0">
    <label htmlFor={htmlFor} className="mb-1.5 block text-[12px] font-medium text-ink-2">
      {label}
    </label>
    {children}
    {error ? (
      <p className="mt-1.5 text-[12px] text-fail">{error}</p>
    ) : hint ? (
      <p className="mt-1.5 text-[12px] leading-4 text-ink-3">{hint}</p>
    ) : null}
  </div>
);
