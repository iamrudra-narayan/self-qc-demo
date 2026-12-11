import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { Toaster } from '../../components/ui/Toaster';

const GRID_BG = {
  backgroundImage:
    'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)',
  backgroundSize: '32px 32px',
} as const;

export const AuthLayout: React.FC = () => (
  <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-rail p-12 text-white lg:flex">
      <div className="absolute inset-0" style={GRID_BG} aria-hidden="true" />
      <div className="relative">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-[12px] font-bold">
            {BRAND.mark}
          </span>
          <span className="text-[14px] font-semibold">{BRAND.productName}</span>
        </Link>
      </div>

      <div className="relative max-w-md">
        <h2 className="text-[28px] font-semibold leading-tight tracking-tight">
          Quality control for every PDF drawing, against your checklist.
        </h2>
        <ul className="mt-8 space-y-4 text-[14px] text-rail-muted">
          {[
            'Standard and domain checklists with item-level results',
            'PASS, FAIL and FLAGGED outcomes with confidence scores',
            'Signed PDF reports for every completed run',
          ].map((item) => (
            <li key={item} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-ring" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative text-[12px] text-rail-muted">
        Access is limited to approved work email domains. {BRAND.company}.
      </div>
    </aside>

    <main className="flex min-h-screen flex-col">
      <div className="flex items-center justify-between px-6 py-5 lg:px-12">
        <Link to="/" className="flex items-center gap-2 lg:hidden">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-[11px] font-bold text-white">
            {BRAND.mark}
          </span>
          <span className="text-[13px] font-semibold text-ink">{BRAND.productName}</span>
        </Link>
        <span className="hidden lg:block" />
      </div>

      <div className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-[380px]">
          <Outlet />
        </div>
      </div>

      <div className="px-6 pb-6 text-center text-[12px] text-ink-4 lg:px-12 lg:text-left">
        Need help? <a href={`mailto:${BRAND.supportEmail}`} className="text-ink-3 hover:text-ink">{BRAND.supportEmail}</a>
      </div>
    </main>

    <Toaster />
  </div>
);
