import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { BRAND } from '../config/brand';

const DrawingPreview: React.FC = () => (
  <div className="overflow-hidden rounded-xl border border-line bg-white shadow-pop">
    <div className="flex items-center justify-between border-b border-line bg-canvas px-4 py-2.5">
      <div className="flex items-center gap-2 text-[12px]">
        <span className="font-mono text-ink-2">Gearbox_Housing_Assembly_RevC.pdf</span>
        <span className="text-ink-4">Sheet 1 of 3</span>
      </div>
      <span className="font-mono text-[11px] text-ink-3">ISO 128 · 1:2</span>
    </div>

    <div className="relative bg-white p-6">
      <svg viewBox="0 0 520 300" className="h-auto w-full" role="img" aria-label="Sample engineering drawing sheet">
        <rect x="10" y="10" width="500" height="280" fill="none" stroke="#98A2B3" strokeWidth="1.2" />
        <rect x="26" y="26" width="468" height="248" fill="none" stroke="#CBD1D9" strokeWidth="0.8" />
        <g fill="none" stroke="#3A404A" strokeWidth="1.4">
          <rect x="70" y="70" width="230" height="130" />
          <circle cx="330" cy="135" r="62" />
          <circle cx="330" cy="135" r="34" strokeDasharray="4 3" />
          <line x1="70" y1="135" x2="300" y2="135" strokeDasharray="10 4 2 4" strokeWidth="0.8" />
          <line x1="185" y1="50" x2="185" y2="215" strokeDasharray="10 4 2 4" strokeWidth="0.8" />
        </g>
        <g stroke="#0F4C81" strokeWidth="0.9" fill="none">
          <line x1="70" y1="54" x2="300" y2="54" />
          <line x1="70" y1="50" x2="70" y2="58" />
          <line x1="300" y1="50" x2="300" y2="58" />
          <line x1="392" y1="73" x2="392" y2="197" />
        </g>
        <text x="172" y="46" fontSize="10" fill="#0F4C81" fontFamily="JetBrains Mono, monospace">Ø230 H7</text>
        <g>
          <circle cx="96" cy="96" r="9" fill="#FDF4E3" stroke="#A15C07" strokeWidth="1" />
          <text x="96" y="99.5" fontSize="10" textAnchor="middle" fill="#A15C07" fontFamily="JetBrains Mono, monospace">1</text>
          <circle cx="400" cy="74" r="9" fill="#FDECEA" stroke="#B42318" strokeWidth="1" />
          <text x="400" y="77.5" fontSize="10" textAnchor="middle" fill="#B42318" fontFamily="JetBrains Mono, monospace">2</text>
          <circle cx="250" cy="200" r="9" fill="#E8F5EE" stroke="#1E7F4F" strokeWidth="1" />
          <text x="250" y="203.5" fontSize="10" textAnchor="middle" fill="#1E7F4F" fontFamily="JetBrains Mono, monospace">3</text>
        </g>
        <g>
          <rect x="300" y="200" width="200" height="74" fill="#FFFFFF" stroke="#3A404A" strokeWidth="1" />
          <line x1="300" y1="224" x2="500" y2="224" stroke="#3A404A" strokeWidth="0.8" />
          <line x1="300" y1="248" x2="500" y2="248" stroke="#3A404A" strokeWidth="0.8" />
          <line x1="410" y1="200" x2="410" y2="274" stroke="#3A404A" strokeWidth="0.8" />
          <text x="308" y="216" fontSize="9" fill="#3A404A" fontFamily="JetBrains Mono, monospace">DRG-4490 REV C</text>
          <text x="308" y="240" fontSize="9" fill="#3A404A" fontFamily="JetBrains Mono, monospace">EN24 STEEL Ra 1.6</text>
          <text x="308" y="264" fontSize="9" fill="#3A404A" fontFamily="JetBrains Mono, monospace">ISO 2768-mK</text>
        </g>
      </svg>
    </div>

    <div className="divide-y divide-line border-t border-line">
      {[
        { n: 1, label: 'Title block: drawing number and revision', result: 'PASS', conf: 96, icon: CheckCircle2, tone: 'text-pass' },
        { n: 2, label: 'BOM balloons match the parts table', result: 'FAIL', conf: 88, icon: XCircle, tone: 'text-fail' },
        { n: 3, label: 'Projection symbol and scale', result: 'FLAGGED', conf: 62, icon: AlertTriangle, tone: 'text-flag' },
      ].map((row) => {
        const Icon = row.icon;
        return (
          <div key={row.n} className="grid grid-cols-[28px_1fr_auto_auto] items-center gap-3 px-4 py-3 text-[13px]">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-canvas font-mono text-[11px] text-ink-3">
              {row.n}
            </span>
            <span className="text-ink-2">{row.label}</span>
            <span className={`flex items-center gap-1.5 text-[12px] font-semibold ${row.tone}`}>
              <Icon className="h-3.5 w-3.5" />
              {row.result}
            </span>
            <span className="w-10 text-right font-mono text-[12px] tabular-nums text-ink-3">{row.conf}%</span>
          </div>
        );
      })}
    </div>
  </div>
);

export const LandingPage: React.FC = () => (
  <div className="min-h-screen bg-white">
    <header className="border-b border-line">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-[12px] font-bold text-white">
            {BRAND.mark}
          </span>
          <span className="text-[14px] font-semibold text-ink">{BRAND.productName}</span>
        </Link>
        <nav className="flex items-center gap-2">
          <Link to="/auth/signin" className="rounded-md px-3 py-2 text-[13px] font-medium text-ink-2 hover:bg-canvas">
            Sign in
          </Link>
          <Link
            to="/auth/signup"
            className="rounded-md bg-accent px-3.5 py-2 text-[13px] font-medium text-white shadow-sm hover:bg-accent-hover"
          >
            Request access
          </Link>
        </nav>
      </div>
    </header>

    <section className="mx-auto grid max-w-[1200px] items-center gap-12 px-6 py-16 lg:grid-cols-[1fr_1.1fr] lg:py-24">
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-wider text-accent">PDF drawing quality control</p>
        <h1 className="mt-3 text-[38px] font-semibold leading-[1.15] tracking-tight text-ink">
          Check engineering drawings against your own QC checklist.
        </h1>
        <p className="mt-5 max-w-xl text-[16px] leading-7 text-ink-3">
          Request access with your work email. Once your administrator approves the request, upload PDF drawings,
          run the checks and download a report for each file.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            to="/auth/signup"
            className="inline-flex h-11 items-center gap-2 rounded-md bg-accent px-5 text-[14px] font-medium text-white shadow-sm hover:bg-accent-hover"
          >
            Request access <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/auth/signin"
            className="inline-flex h-11 items-center rounded-md border border-line-strong px-5 text-[14px] font-medium text-ink-2 hover:bg-canvas"
          >
            Sign in
          </Link>
        </div>
        <p className="mt-6 text-[13px] text-ink-4">
          Personal email providers are not accepted. Limits depend on your organisation's domain policy.
        </p>
      </div>
      <DrawingPreview />
    </section>

    <section className="border-t border-line bg-canvas/50">
      <div className="mx-auto max-w-[1200px] px-6 py-16">
        <h2 className="text-[20px] font-semibold tracking-tight text-ink">How access works</h2>
        <div className="mt-8 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-4">
          {[
            { t: 'Request access', d: 'Sign up with your work email and a password.' },
            { t: 'Confirm your email', d: 'Open the link in your inbox. It is valid for 24 hours.' },
            { t: 'Wait for approval', d: 'An administrator reviews and approves your request.' },
            { t: 'Run QC', d: 'Choose a checklist, add PDF drawings and review the results.' },
          ].map((s, i) => (
            <div key={s.t} className="bg-white p-6">
              <div className="font-mono text-[12px] text-accent">0{i + 1}</div>
              <div className="mt-3 text-[14px] font-semibold text-ink">{s.t}</div>
              <p className="mt-1.5 text-[13px] leading-5 text-ink-3">{s.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-[12px] text-ink-3">
        <span>
          {BRAND.company} · {BRAND.fullName}
        </span>
        <a href={`mailto:${BRAND.supportEmail}`} className="hover:text-ink">
          {BRAND.supportEmail}
        </a>
      </div>
    </footer>
  </div>
);
