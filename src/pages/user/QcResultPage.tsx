import React, { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, FileText, Printer, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';
import { cls } from '../../components/ui/styles';
import { BRAND } from '../../config/brand';
import { formatDateTime, formatMb, percent } from '../../lib/format';
import type { ItemResultStatus } from '../../types';

type Filter = 'ALL' | ItemResultStatus;

export const QcResultPage: React.FC = () => {
  const { runId } = useParams();
  const [params] = useSearchParams();
  const { qcRuns, currentUser, platformSettings, addAuditLog, notify } = useApp();
  const [filter, setFilter] = useState<Filter>('ALL');
  const [reportOpen, setReportOpen] = useState(params.get('report') === '1');

  const run = qcRuns.find((r) => r.id === runId);

  // Users can only open their own runs. Other IDs look the same as missing ones.
  if (!run || run.userId !== currentUser.id) {
    return (
      <div>
        <PageHeader breadcrumb="Workspace" title="Run not found" />
        <section className={cls.card}>
          <EmptyState
            title="We could not find that run"
            description="It may have been removed, or it belongs to another account."
            action={
              <Link to="/app/projects" className={cls.btnSecondary}>
                <ArrowLeft className="h-4 w-4" /> Back to projects
              </Link>
            }
          />
        </section>
      </div>
    );
  }

  const threshold = platformSettings.confidenceThreshold;
  const failed = run.status === 'FAILED' || run.status === 'CANCELLED';
  const rows = run.itemResults.filter((r) => filter === 'ALL' || r.result === filter);
  const counts = {
    ALL: run.itemResults.length,
    PASS: run.summary.passed,
    FAIL: run.summary.failed,
    FLAGGED: run.summary.flagged,
  };
  const passRate = percent(run.summary.passed, run.summary.total);

  const openReport = () => {
    addAuditLog('PDF_REPORT_VIEWED', 'qc_runs', run.id, undefined, 'Signed report link issued (5 min)');
    setReportOpen(true);
  };

  const FILTERS: { key: Filter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'FAIL', label: 'Failed' },
    { key: 'FLAGGED', label: 'Flagged' },
    { key: 'PASS', label: 'Passed' },
  ];

  return (
    <div>
      <div className="pb-6">
        <Link
          to={run.projectId ? `/app/projects/${run.projectId}?tab=history` : '/app/projects'}
          className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-3 hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Project history
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-[22px] font-semibold tracking-tight text-ink">{run.id}</h1>
              <StatusPill value={run.status} />
            </div>
            <p className="mt-1 text-[13px] text-ink-3">
              {run.checklistName} · v{run.checklistVersion} · {formatDateTime(run.createdAt)}
            </p>
          </div>
          <button type="button" onClick={openReport} disabled={failed} className={cls.btnPrimary}>
            <FileText className="h-4 w-4" /> View report
          </button>
        </div>
      </div>

      {run.error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-md border border-fail/25 bg-fail-soft px-4 py-3 text-[13px] text-fail">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{run.error}</span>
        </div>
      )}

      {!failed && (
        <section className={`${cls.card} mb-6 grid grid-cols-2 divide-x divide-y divide-line md:grid-cols-4 md:divide-y-0`}>
          <Stat label="Pass rate" value={`${passRate}%`} tone="text-ink" bar={passRate} />
          <Stat label="Passed" value={run.summary.passed} tone="text-pass" />
          <Stat label="Failed" value={run.summary.failed} tone="text-fail" />
          <Stat label="Flagged for review" value={run.summary.flagged} tone="text-flag" />
        </section>
      )}

      <section className={`${cls.card} mb-6`}>
        <div className={cls.cardHead}>
          <h2 className={cls.cardTitle}>Drawings checked</h2>
          <span className="text-[12px] text-ink-3">{run.files.length} file{run.files.length === 1 ? '' : 's'}</span>
        </div>
        <ul className="flex flex-wrap gap-2 px-5 py-4">
          {run.files.map((f) => (
            <li key={f.id} className="flex items-center gap-2 rounded-md border border-line bg-canvas/50 px-3 py-1.5 text-[12px]">
              <FileText className="h-3.5 w-3.5 text-fail" />
              <span className="font-mono text-ink-2">{f.fileName}</span>
              <span className="font-mono text-ink-4">{formatMb(f.sizeMb)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={cls.card}>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-3">
          <div className="flex items-center gap-1">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={filter === f.key}
                className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition ${
                  filter === f.key ? 'bg-accent-soft text-accent' : 'text-ink-3 hover:bg-canvas hover:text-ink'
                }`}
              >
                {f.label}
                <span className="ml-1.5 font-mono text-[12px] tabular-nums opacity-70">{counts[f.key]}</span>
              </button>
            ))}
          </div>
          <span className="text-[12px] text-ink-3">Flagged below {threshold}% confidence</span>
        </div>

        {failed ? (
          <EmptyState title="No results for this run" description="The run did not complete, so there are no check results." />
        ) : rows.length === 0 ? (
          <EmptyState title="No checks in this view" description="Choose another filter to see results." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line bg-canvas/50">
                <tr>
                  <th className={cls.th}>Section</th>
                  <th className={cls.th}>Check</th>
                  <th className={cls.th}>Result</th>
                  <th className={cls.th}>Confidence</th>
                  <th className={cls.th}>Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.itemId} className="align-top">
                    <td className={`${cls.td} whitespace-nowrap text-[12px] font-medium uppercase tracking-wide text-ink-3`}>
                      {r.section}
                    </td>
                    <td className={`${cls.td} min-w-[200px] font-medium text-ink`}>{r.title}</td>
                    <td className={cls.td}>
                      <StatusPill value={r.result} />
                    </td>
                    <td className={cls.td}>
                      <div className="flex items-center gap-3">
                        <div className="relative h-1.5 w-28 rounded-full bg-canvas">
                          <div
                            className={`absolute inset-y-0 left-0 rounded-full ${r.confidence < threshold ? 'bg-flag' : 'bg-accent'}`}
                            style={{ width: `${r.confidence}%` }}
                          />
                          <div className="absolute -bottom-1 -top-1 w-px bg-ink-3" style={{ left: `${threshold}%` }} aria-hidden="true" />
                        </div>
                        <span className="font-mono text-[12px] tabular-nums text-ink-2">{r.confidence}%</span>
                      </div>
                    </td>
                    <td className={`${cls.td} min-w-[260px] text-[13px] leading-5 text-ink-3`}>{r.remarks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Inspection report"
        description={`${run.id} · ${run.checklistName}`}
        size="xl"
        footer={
          <>
            <button type="button" className={cls.btnSecondary} onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </button>
            <button type="button" className={cls.btnPrimary} onClick={() => setReportOpen(false)}>
              Close
            </button>
          </>
        }
      >
        <div className="rounded-lg border border-line bg-white p-8">
          <div className="flex items-start justify-between gap-6 border-b border-ink pb-5">
            <div>
              <div className="text-[16px] font-semibold text-ink">{BRAND.fullName}</div>
              <div className="mt-1 text-[12px] text-ink-3">Inspection report · {run.checklistName} (v{run.checklistVersion})</div>
            </div>
            <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1 text-right text-[12px]">
              <dt className="text-ink-3">Run</dt>
              <dd className="font-mono text-ink">{run.id}</dd>
              <dt className="text-ink-3">Domain</dt>
              <dd className="font-mono text-ink">{run.domain}</dd>
              <dt className="text-ink-3">Date</dt>
              <dd className="text-ink">{formatDateTime(run.createdAt)}</dd>
            </dl>
          </div>

          <div className="mt-5 grid grid-cols-4 gap-3 text-center text-[12px]">
            {[
              { l: 'Total', v: run.summary.total, c: 'text-ink' },
              { l: 'Passed', v: run.summary.passed, c: 'text-pass' },
              { l: 'Failed', v: run.summary.failed, c: 'text-fail' },
              { l: 'Flagged', v: run.summary.flagged, c: 'text-flag' },
            ].map((s) => (
              <div key={s.l} className="rounded-md border border-line py-3">
                <div className={`font-mono text-[18px] font-semibold tabular-nums ${s.c}`}>{s.v}</div>
                <div className="mt-0.5 text-ink-3">{s.l}</div>
              </div>
            ))}
          </div>

          <table className="mt-6 w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-line text-[11px] uppercase tracking-wider text-ink-3">
                <th className="py-2 font-semibold">Check</th>
                <th className="py-2 font-semibold">Result</th>
                <th className="py-2 text-right font-semibold">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {run.itemResults.map((r) => (
                <tr key={r.itemId}>
                  <td className="py-2.5 pr-4 text-ink">{r.title}</td>
                  <td className="py-2.5">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      {r.result === 'PASS' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-pass" />
                      ) : r.result === 'FAIL' ? (
                        <XCircle className="h-3.5 w-3.5 text-fail" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 text-flag" />
                      )}
                      {r.result}
                    </span>
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums">{r.confidence}%</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-8 flex justify-between border-t border-line pt-4 text-[11px] text-ink-4">
            <span>{BRAND.productName} · PDF only</span>
            <span>Generated for {run.userEmail}</span>
          </div>
        </div>
      </Modal>
    </div>
  );
};

const Stat: React.FC<{ label: string; value: number | string; tone: string; bar?: number }> = ({ label, value, tone, bar }) => (
  <div className="px-5 py-4">
    <div className="text-[12px] font-medium text-ink-3">{label}</div>
    <div className={`mt-1 font-mono text-[24px] font-semibold tabular-nums ${tone}`}>{value}</div>
    {typeof bar === 'number' && (
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-canvas">
        <div className="h-full rounded-full bg-accent" style={{ width: `${bar}%` }} />
      </div>
    )}
  </div>
);
