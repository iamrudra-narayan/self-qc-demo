import React from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumb?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, description, breadcrumb, actions }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 pb-6">
    <div className="min-w-0">
      {breadcrumb && <div className="mb-1.5 text-[12px] font-medium text-ink-3">{breadcrumb}</div>}
      <h1 className="text-[22px] font-semibold tracking-tight text-ink">{title}</h1>
      {description && <p className="mt-1 max-w-2xl text-[13px] leading-5 text-ink-3">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);
