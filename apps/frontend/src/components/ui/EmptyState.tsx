import React from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action, icon }) => (
  <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
    {icon && <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-ink-3">{icon}</div>}
    <div className="text-[14px] font-semibold text-ink">{title}</div>
    {description && <p className="mt-1 max-w-sm text-[13px] leading-5 text-ink-3">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
