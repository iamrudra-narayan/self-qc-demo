import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, CircleAlert, FileText, FolderOpen, Loader2, Search, UploadCloud, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { EmptyState } from '../../components/ui/EmptyState';
import { cls } from '../../components/ui/styles';
import { formatMb } from '../../lib/format';
import type { Checklist, ChecklistItem, QcRunFile } from '../../types';

// Enables folder selection in Chromium/Edge/Safari. Not in React's typings, so cast.
const FOLDER_ATTR = { webkitdirectory: '', directory: '' } as Record<string, string>;

const STEP_LABELS = ['Checklist', 'Drawings', 'Review'];

interface RunQcPageProps {
  projectId?: string;
  embedded?: boolean;
}

export const RunQcPage: React.FC<RunQcPageProps> = ({ projectId, embedded = false }) => {
  const { currentUser, checklists, samplePdfs, getEffectivePolicy, createSimulatedQcRun, notify } = useApp();
  const navigate = useNavigate();

  const policy = getEffectivePolicy(currentUser.domain, currentUser.overrides);
  const available = useMemo(
    () =>
      checklists.filter(
        (c) =>
          c.status === 'PUBLISHED' &&
          (!projectId || c.projectId === projectId) &&
          (c.scope === 'STANDARD' || (c.scope === 'DOMAIN' && c.domain === currentUser.domain))
      ),
    [checklists, currentUser.domain, projectId]
  );

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [query, setQuery] = useState('');
  const [checklistId, setChecklistId] = useState<string>(available[0]?.id ?? '');
  const checklist: Checklist | undefined = available.find((c) => c.id === checklistId) ?? available[0];
  const [itemIds, setItemIds] = useState<string[]>(available[0]?.items.map((i) => i.id) ?? []);
  const [activeSection, setActiveSection] = useState<string>('ALL');
  const [checkQuery, setCheckQuery] = useState('');

  const scopedSamples = useMemo(() => {
    if (checklist) {
      const exact = samplePdfs.filter((s) => s.checklistId === checklist.id);
      if (exact.length > 0) return exact;
    }
    return projectId ? samplePdfs.filter((s) => s.projectId === projectId) : samplePdfs;
  }, [samplePdfs, checklist, projectId]);
  const [files, setFiles] = useState<QcRunFile[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [stage, setStage] = useState<'QUEUED' | 'PROCESSING'>('QUEUED');
  const timers = useRef<number[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const filteredChecklists = available.filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase()));

  const groups = useMemo(() => {
    const map = new Map<string, ChecklistItem[]>();
    checklist?.items.forEach((item) => map.set(item.section, [...(map.get(item.section) ?? []), item]));
    return Array.from(map.entries());
  }, [checklist]);

  const totalItems = checklist?.items.length ?? 0;
  const selectedCount = itemIds.length;
  const dailyRemaining = policy.unlimitedRuns ? null : Math.max(0, policy.dailyLimit - currentUser.usage.dailyUsed);
  const noRunsLeft = dailyRemaining === 0;

  const selectChecklist = (c: Checklist) => {
    setChecklistId(c.id);
    setItemIds(c.items.map((i) => i.id));
    setActiveSection('ALL');
    setCheckQuery('');
    setNotice(null);
  };

  const toggleItem = (id: string) =>
    setItemIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleGroup = (items: ChecklistItem[]) => {
    const ids = items.map((i) => i.id);
    const allOn = ids.every((id) => itemIds.includes(id));
    setItemIds((prev) => (allOn ? prev.filter((id) => !ids.includes(id)) : Array.from(new Set([...prev, ...ids]))));
  };

  const addFiles = (incoming: FileList | File[] | null) => {
    if (!incoming) return;
    const next = [...files];
    let message: string | null = null;
    for (const f of Array.from(incoming)) {
      const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        message = `${f.name} was skipped. Only PDF files are accepted.`;
        continue;
      }
      const sizeMb = Number((f.size / 1048576).toFixed(2));
      if (sizeMb > policy.maxFileSizeMb) {
        message = `${f.name} is ${formatMb(sizeMb)}. Your limit is ${policy.maxFileSizeMb} MB per file.`;
        continue;
      }
      if (next.some((x) => x.fileName === f.name)) continue;
      if (next.length >= policy.maxFilesPerRun) {
        message = `You can add up to ${policy.maxFilesPerRun} files per run.`;
        break;
      }
      next.push({
        id: `up_${Date.now()}_${next.length}`,
        fileName: f.name,
        sizeMb,
        mimeType: 'application/pdf',
        scanStatus: 'CLEAN',
      });
    }
    setFiles(next);
    setNotice(message);
  };

  const toggleSample = (pdfId: string) => {
    const sample = samplePdfs.find((p) => p.id === pdfId);
    if (!sample) return;
    if (files.some((f) => f.id === sample.id)) {
      setFiles((prev) => prev.filter((f) => f.id !== sample.id));
      setNotice(null);
      return;
    }
    if (files.length >= policy.maxFilesPerRun) {
      setNotice(`You can add up to ${policy.maxFilesPerRun} files per run.`);
      return;
    }
    setFiles((prev) => [
      ...prev,
      { id: sample.id, fileName: sample.fileName, sizeMb: sample.sizeMb, mimeType: 'application/pdf', scanStatus: 'CLEAN' },
    ]);
    setNotice(null);
  };

  const submitRun = () => {
    if (!checklist || itemIds.length === 0 || files.length === 0) return;
    if (noRunsLeft) {
      setNotice('You have used all runs for today. Try again after the daily reset.');
      return;
    }
    setStep(4);
    setStage('QUEUED');
    timers.current.push(window.setTimeout(() => setStage('PROCESSING'), 2000));
    timers.current.push(
      window.setTimeout(() => {
        const simulateFail = files.some((f) => /corrupt|fail/i.test(f.fileName));
        const run = createSimulatedQcRun({ checklistId: checklist.id, selectedItemIds: itemIds, files, simulateFail });
        if (run.status === 'FAILED') {
          notify('warning', `Run ${run.id} could not be completed. No run was charged to your quota.`);
        } else {
          notify('success', `Run ${run.id} is complete.`);
        }
        navigate(`/app/results/${run.id}`);
      }, 4000)
    );
  };

  const cancelQueued = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setStep(3);
    notify('info', 'Run cancelled. The reserved quota was released.');
  };

  const totalMb = files.reduce((sum, f) => sum + f.sizeMb, 0);

  return (
    <div>
      {!embedded && (
        <PageHeader
          breadcrumb="Workspace"
          title="New QC run"
          description="Choose a checklist, add PDF drawings, then review and run the check."
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          {step <= 3 && (
            <ol className="flex items-center gap-2" aria-label="Progress">
              {STEP_LABELS.map((label, i) => {
                const n = i + 1;
                const done = step > n;
                const active = step === n;
                return (
                  <li key={label} className="flex flex-1 items-center gap-2">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${
                        done ? 'bg-pass text-white' : active ? 'bg-accent text-white' : 'bg-line text-ink-3'
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" /> : n}
                    </span>
                    <span className={`text-[13px] ${active ? 'font-semibold text-ink' : 'text-ink-3'}`}>{label}</span>
                    {i < STEP_LABELS.length - 1 && <span className="ml-2 h-px flex-1 bg-line" />}
                  </li>
                );
              })}
            </ol>
          )}

          {step === 1 && (
            <>
              <section className={cls.card}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
                  <div className="flex items-center gap-2">
                    <h2 className={cls.cardTitle}>Choose a checklist</h2>
                    <span className="font-mono text-[12px] text-ink-4">({filteredChecklists.length})</span>
                  </div>
                  <div className="relative w-52">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-4" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search checklists"
                      aria-label="Search checklists"
                      className={`${cls.input} h-8 pl-8 text-[12px]`}
                    />
                  </div>
                </div>
                {filteredChecklists.length === 0 ? (
                  <EmptyState title="No checklists match" description="Try a different search term." />
                ) : (
                  <div className="scroll-thin grid max-h-[168px] gap-2.5 overflow-y-auto p-3.5 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredChecklists.map((c) => {
                      const selected = c.id === checklistId;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => selectChecklist(c)}
                          aria-pressed={selected}
                          className={`rounded-lg border p-3 text-left transition ${
                            selected ? 'border-accent bg-accent-soft/45 ring-1 ring-accent' : 'border-line hover:border-line-strong hover:bg-canvas/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13px] font-semibold text-ink">{c.name}</span>
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                selected ? 'border-accent bg-accent' : 'border-line-strong'
                              }`}
                            >
                              {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-[12px] text-ink-3">{c.description}</p>
                          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-3">
                            {!embedded && <StatusPill value={c.scope} />}
                            <span className="font-mono">v{c.version}</span>
                            <span>·</span>
                            <span>{c.items.length} checks</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {checklist && (
                <section className={cls.card}>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
                    <div>
                      <h2 className={cls.cardTitle}>Checks to run</h2>
                      <p className="text-[12px] text-ink-3">
                        <span className="font-mono font-medium text-ink-2">{selectedCount}</span> of {totalItems} selected
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative w-48">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-4" />
                        <input
                          value={checkQuery}
                          onChange={(e) => setCheckQuery(e.target.value)}
                          placeholder="Filter checks"
                          aria-label="Filter checks"
                          className={`${cls.input} h-8 pl-8 text-[12px]`}
                        />
                      </div>
                      <button
                        type="button"
                        className={cls.btnGhost}
                        onClick={() => setItemIds(checklist.items.map((i) => i.id))}
                      >
                        Select all
                      </button>
                      <button type="button" className={cls.btnGhost} onClick={() => setItemIds([])}>
                        Clear
                      </button>
                    </div>
                  </div>

                  {/* Category filter pills */}
                  <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-canvas/40 px-4 py-2">
                    <button
                      type="button"
                      onClick={() => setActiveSection('ALL')}
                      className={`rounded-full px-2.5 py-1 text-[12px] font-medium transition ${
                        activeSection === 'ALL' ? 'bg-accent text-white' : 'bg-white text-ink-3 ring-1 ring-line hover:text-ink'
                      }`}
                    >
                      All <span className="ml-1 font-mono text-[11px] opacity-80">{selectedCount}/{totalItems}</span>
                    </button>
                    {groups.map(([section, items]) => {
                      const on = items.filter((i) => itemIds.includes(i.id)).length;
                      const active = activeSection === section;
                      return (
                        <button
                          key={section}
                          type="button"
                          onClick={() => setActiveSection(section)}
                          className={`rounded-full px-2.5 py-1 text-[12px] font-medium transition ${
                            active ? 'bg-accent text-white' : 'bg-white text-ink-3 ring-1 ring-line hover:text-ink'
                          }`}
                        >
                          {section} <span className="ml-1 font-mono text-[11px] opacity-80">{on}/{items.length}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Compact scrollable checks list */}
                  <div className="scroll-thin max-h-[320px] divide-y divide-line overflow-y-auto">
                    {groups
                      .filter(([section]) => activeSection === 'ALL' || section === activeSection)
                      .map(([section, items]) => {
                        const q = checkQuery.trim().toLowerCase();
                        const visibleItems = q
                          ? items.filter((i) => i.title.toLowerCase().includes(q) || i.section.toLowerCase().includes(q))
                          : items;
                        if (visibleItems.length === 0) return null;
                        const on = items.filter((i) => itemIds.includes(i.id)).length;
                        const allOn = on === items.length;
                        return (
                          <div key={section}>
                            <label className="sticky top-0 z-10 flex cursor-pointer items-center gap-2.5 border-b border-line/60 bg-canvas/95 px-4 py-2 backdrop-blur-sm">
                              <input
                                type="checkbox"
                                checked={allOn}
                                ref={(el) => {
                                  if (el) el.indeterminate = on > 0 && !allOn;
                                }}
                                onChange={() => toggleGroup(items)}
                                className="h-3.5 w-3.5 rounded border-line-strong accent-accent"
                              />
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-2">{section}</span>
                              <span className="ml-auto font-mono text-[11px] text-ink-3">
                                {on}/{items.length}
                              </span>
                            </label>
                            <ul className="divide-y divide-line/60">
                              {visibleItems.map((item) => (
                                <li key={item.id}>
                                  <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 transition hover:bg-canvas/50">
                                    <input
                                      type="checkbox"
                                      checked={itemIds.includes(item.id)}
                                      onChange={() => toggleItem(item.id)}
                                      className="h-4 w-4 shrink-0 rounded border-line-strong accent-accent"
                                    />
                                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink" title={item.title}>
                                      {item.title}
                                    </span>
                                    {item.severity && (
                                      <span className="shrink-0 rounded bg-canvas px-1.5 py-0.5 text-[11px] font-medium text-ink-3">
                                        {item.severity}
                                      </span>
                                    )}
                                  </label>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                  </div>

                  <div className="flex items-center justify-between border-t border-line bg-canvas/40 px-4 py-3">
                    <span className="text-[12px] text-ink-3">
                      <span className="font-mono font-medium text-ink">{selectedCount}</span> checks ready
                    </span>
                    <button type="button" className={cls.btnPrimary} disabled={selectedCount === 0} onClick={() => setStep(2)}>
                      Continue to drawings
                    </button>
                  </div>
                </section>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <section className={cls.card}>
                <div className={cls.cardHead}>
                  <div>
                    <h2 className={cls.cardTitle}>Add PDF drawings</h2>
                    <p className="mt-0.5 text-[12px] text-ink-3">
                      PDF only. Up to {policy.maxFilesPerRun} files, {policy.maxFileSizeMb} MB each.
                    </p>
                  </div>
                  <span className="font-mono text-[12px] text-ink-3">
                    {files.length} / {policy.maxFilesPerRun}
                  </span>
                </div>

                <div className="p-5">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      addFiles(e.dataTransfer.files);
                    }}
                    className={`flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-9 text-center transition ${
                      dragging ? 'border-accent bg-accent-soft/50' : 'border-line-strong bg-canvas/40'
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-accent shadow-panel">
                      <UploadCloud className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-[14px] font-medium text-ink">Drop PDF drawings here</p>
                    <p className="mt-1 text-[12px] text-ink-3">or choose them from your computer</p>
                    <p className="mt-2 text-[11px] text-ink-4">
                      Demo tip: a file name containing “corrupt” simulates an engine failure.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <button type="button" className={cls.btnSecondary} onClick={() => fileRef.current?.click()}>
                        <FileText className="h-4 w-4" /> Choose files
                      </button>
                      <button type="button" className={cls.btnSecondary} onClick={() => folderRef.current?.click()}>
                        <FolderOpen className="h-4 w-4" /> Choose folder
                      </button>
                    </div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="application/pdf,.pdf"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        addFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={folderRef}
                      type="file"
                      multiple
                      className="hidden"
                      {...FOLDER_ATTR}
                      onChange={(e) => {
                        addFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </div>

                  {notice && (
                    <div role="alert" className="mt-4 flex items-start gap-2 rounded-md border border-flag/25 bg-flag-soft px-3.5 py-2.5 text-[13px] text-flag">
                      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{notice}</span>
                    </div>
                  )}

                  {files.length > 0 && (
                    <ul className="mt-5 divide-y divide-line rounded-md border border-line">
                      {files.map((f) => (
                        <li key={f.id} className="flex items-center gap-3 px-4 py-2.5">
                          <FileText className="h-4 w-4 shrink-0 text-fail" />
                          <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink">{f.fileName}</span>
                          <span className="font-mono text-[12px] text-ink-3">{formatMb(f.sizeMb)}</span>
                          <button
                            type="button"
                            onClick={() => setFiles((prev) => prev.filter((x) => x.id !== f.id))}
                            aria-label={`Remove ${f.fileName}`}
                            className="rounded p-1 text-ink-4 hover:bg-canvas hover:text-ink"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>

              <section className={cls.card}>
                <div className={cls.cardHead}>
                  <div>
                    <h2 className={cls.cardTitle}>Sample drawings</h2>
                    <p className="mt-0.5 text-[12px] text-ink-3">Use the library drawings to try the workflow.</p>
                  </div>
                </div>
                {scopedSamples.length === 0 ? (
                  <EmptyState title="No sample drawings for this checklist" description="Upload your own PDF drawings above or ask an administrator to add samples." />
                ) : (
                  <ul className="divide-y divide-line">
                    {scopedSamples.map((pdf) => {
                      const picked = files.some((f) => f.id === pdf.id);
                      return (
                        <li key={pdf.id}>
                          <button
                            type="button"
                            onClick={() => toggleSample(pdf.id)}
                            aria-pressed={picked}
                            className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-canvas/50"
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                picked ? 'border-accent bg-accent text-white' : 'border-line-strong bg-white'
                              }`}
                            >
                              {picked && <Check className="h-3 w-3" />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-mono text-[12px] text-ink">{pdf.fileName}</span>
                              <span className="block text-[12px] text-ink-3">
                                {pdf.category} · {pdf.pages} {pdf.pages === 1 ? 'sheet' : 'sheets'}
                              </span>
                            </span>
                            <span className="font-mono text-[12px] text-ink-3">{formatMb(pdf.sizeMb)}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <div className="flex items-center justify-between">
                <button type="button" className={cls.btnSecondary} onClick={() => setStep(1)}>
                  Back
                </button>
                <button type="button" className={cls.btnPrimary} disabled={files.length === 0} onClick={() => setStep(3)}>
                  Review run
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <section className={cls.card}>
                <div className={cls.cardHead}>
                  <h2 className={cls.cardTitle}>Review before running</h2>
                </div>
                <dl className="grid gap-x-8 gap-y-4 px-5 py-5 text-[13px] sm:grid-cols-2">
                  <div>
                    <dt className="text-ink-3">Checklist</dt>
                    <dd className="mt-0.5 font-medium text-ink">{checklist?.name}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-3">Checks</dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      {selectedCount} of {totalItems} selected
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-3">Drawings</dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      {files.length} PDF{files.length === 1 ? '' : 's'} · {formatMb(totalMb)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-3">Runs left today</dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      {policy.unlimitedRuns ? 'Unlimited' : `${dailyRemaining} of ${policy.dailyLimit}`}
                    </dd>
                  </div>
                </dl>
                <div className="border-t border-line px-5 py-4">
                  <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-ink-3">Drawings</div>
                  <ul className="space-y-1.5">
                    {files.map((f) => (
                      <li key={f.id} className="flex items-center gap-2 font-mono text-[12px] text-ink-2">
                        <FileText className="h-3.5 w-3.5 text-ink-4" />
                        <span className="truncate">{f.fileName}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              {noRunsLeft && (
                <div className="flex items-start gap-2 rounded-md border border-fail/25 bg-fail-soft px-3.5 py-2.5 text-[13px] text-fail">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  You have used all runs for today. Try again after the daily reset.
                </div>
              )}

              <div className="flex items-center justify-between">
                <button type="button" className={cls.btnSecondary} onClick={() => setStep(2)}>
                  Back
                </button>
                <button type="button" className={cls.btnPrimary} onClick={submitRun} disabled={noRunsLeft}>
                  Run QC check
                </button>
              </div>
            </>
          )}

          {step === 4 && (
            <section className={`${cls.card} px-6 py-10`}>
              <h2 className="text-[16px] font-semibold text-ink">
                {stage === 'QUEUED' ? 'Your run is queued' : 'Checking your drawings'}
              </h2>
              <p className="mt-1 text-[13px] text-ink-3">
                {stage === 'QUEUED'
                  ? 'The run is waiting for a free engine slot. Your quota is held until it completes.'
                  : `Running ${selectedCount} checks across ${files.length} drawing${files.length === 1 ? '' : 's'}.`}
              </p>

              <ol className="mt-8 max-w-md space-y-5">
                {[
                  { label: 'Queued', done: stage === 'PROCESSING', active: stage === 'QUEUED' },
                  { label: 'Processing', done: false, active: stage === 'PROCESSING' },
                  { label: 'Report ready', done: false, active: false },
                ].map((s) => (
                  <li key={s.label} className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full ${
                        s.done ? 'bg-pass text-white' : s.active ? 'bg-accent-soft text-accent' : 'bg-canvas text-ink-4'
                      }`}
                    >
                      {s.done ? <Check className="h-3.5 w-3.5" /> : s.active ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    </span>
                    <span className={`text-[13px] ${s.active || s.done ? 'font-medium text-ink' : 'text-ink-4'}`}>{s.label}</span>
                  </li>
                ))}
              </ol>

              {stage === 'QUEUED' && (
                <button type="button" onClick={cancelQueued} className={`${cls.btnDanger} mt-8`}>
                  Cancel run
                </button>
              )}
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <section className={cls.card}>
            <div className={cls.cardHead}>
              <h2 className={cls.cardTitle}>Run summary</h2>
            </div>
            <dl className="divide-y divide-line text-[13px]">
              <SummaryRow label="Checklist" value={checklist?.name ?? 'None selected'} />
              <SummaryRow label="Checks" value={`${selectedCount} of ${totalItems}`} mono />
              <SummaryRow label="Drawings" value={`${files.length} of ${policy.maxFilesPerRun}`} mono />
              <SummaryRow label="File size limit" value={`${policy.maxFileSizeMb} MB each`} mono />
              <SummaryRow
                label="Runs left today"
                value={policy.unlimitedRuns ? 'Unlimited' : `${dailyRemaining} of ${policy.dailyLimit}`}
                mono={!policy.unlimitedRuns}
              />
            </dl>
            <div className="border-t border-line px-5 py-3.5 text-[12px] leading-5 text-ink-3">
              Uploaded PDFs are not stored after processing — only the generated QC report is retained. Results below the confidence threshold are flagged for manual review.
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};

const SummaryRow: React.FC<{ label: string; value: string; mono?: boolean }> = ({ label, value, mono }) => (
  <div className="flex items-start justify-between gap-4 px-5 py-3">
    <dt className="shrink-0 text-ink-3">{label}</dt>
    <dd className={`min-w-0 text-right font-medium text-ink ${mono ? 'font-mono tabular-nums' : ''}`}>{value}</dd>
  </div>
);
