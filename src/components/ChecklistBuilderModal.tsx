import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal } from './ui/Modal';
import { Field } from './ui/Field';
import { cls } from './ui/styles';
import { CAD_FETCHER_OPTIONS } from '../data/mockData';
import type { Checklist, ChecklistItem, ChecklistScope, ChecklistStatus } from '../types';

interface DraftCheck {
  key: string;
  id?: string;
  section: string;
  title: string;
  severity: string;
  expected: string;
  cadFetchers: string[];
}

const newKey = () => `chk_${Math.random().toString(36).slice(2, 9)}`;

const emptyCheck = (): DraftCheck => ({
  key: newKey(),
  section: '',
  title: '',
  severity: '',
  expected: '',
  cadFetchers: [],
});

/* ------------------------------------------------------------------ */
/* Multi-select dropdown for preloaded CAD Fetchers                    */
/* ------------------------------------------------------------------ */

const CadFetchersSelect: React.FC<{
  value: string[];
  onChange: (next: string[]) => void;
}> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const toggle = (option: string) => {
    onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`${cls.input} flex items-center justify-between gap-2 text-left`}
      >
        <span className={value.length === 0 ? 'text-ink-4' : 'truncate text-ink'}>
          {value.length === 0 ? 'Select CAD fetchers (e.g. Title block, Sheets)...' : `${value.length} selected`}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-ink-3 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-20 mt-1 max-h-48 overflow-y-auto rounded-md border border-line-strong bg-white py-1 shadow-pop">
          {CAD_FETCHER_OPTIONS.map((opt) => {
            const active = value.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => toggle(opt)}
                className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-[13px] text-ink hover:bg-canvas"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    active ? 'border-accent bg-accent text-white' : 'border-line-strong bg-white'
                  }`}
                >
                  {active && <Check className="h-3 w-3" />}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      )}

      {value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {value.map((chip) => (
            <span
              key={chip}
              className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-white px-2.5 py-0.5 text-[12px] text-ink-2"
            >
              {chip}
              <button
                type="button"
                aria-label={`Remove ${chip}`}
                onClick={() => toggle(chip)}
                className="rounded-full p-0.5 text-ink-4 hover:bg-canvas hover:text-ink"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Read-only Check Card (matches screenshot layout)                    */
/* ------------------------------------------------------------------ */

export const CheckItemCard: React.FC<{ item: ChecklistItem; onEdit?: () => void }> = ({ item, onEdit }) => (
  <div className="rounded-lg border border-line bg-white p-4">
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">Category</div>
        <div className="mt-0.5 text-[13px] font-medium text-ink">{item.section}</div>
      </div>
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label="Edit check"
          className="rounded-md border border-line p-1.5 text-ink-3 transition hover:bg-canvas hover:text-ink"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
    </div>

    <div className="mt-3">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">Check</div>
      <p className="mt-0.5 text-[13px] leading-5 text-ink">{item.title}</p>
    </div>

    <div className="mt-3">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">Severity</div>
      <div className="mt-0.5 text-[13px] text-ink">{item.severity || 'major'}</div>
    </div>

    {item.expected && (
      <div className="mt-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">Expected</div>
        <p className="mt-0.5 whitespace-pre-line text-[13px] leading-5 text-ink-2">{item.expected}</p>
      </div>
    )}

    {item.cadFetchers && item.cadFetchers.length > 0 && (
      <div className="mt-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">CAD Fetchers</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {item.cadFetchers.map((f) => (
            <span key={f} className="rounded-full border border-line-strong bg-white px-2.5 py-0.5 text-[12px] text-ink-2">
              {f}
            </span>
          ))}
        </div>
      </div>
    )}
  </div>
);

/* ------------------------------------------------------------------ */
/* Main Checklist Builder Modal (Master-Detail, zero long scroll)      */
/* ------------------------------------------------------------------ */

interface ChecklistBuilderModalProps {
  open: boolean;
  onClose: () => void;
  initial: Checklist | null;
  mode: 'ADMIN' | 'USER';
}

export const ChecklistBuilderModal: React.FC<ChecklistBuilderModalProps> = ({ open, onClose, initial, mode }) => {
  const { domains, currentUser, saveChecklist } = useApp();
  const domainOptions = domains.filter((d) => d.domain !== '*');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [scope, setScope] = useState<ChecklistScope>(mode === 'ADMIN' ? 'STANDARD' : 'DOMAIN');
  const [domain, setDomain] = useState(mode === 'USER' ? currentUser.domain : domainOptions[0]?.domain ?? '');
  const [status, setStatus] = useState<ChecklistStatus>('PUBLISHED');
  const [checks, setChecks] = useState<DraftCheck[]>([]);

  // Active check being created or edited in the right pane
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [form, setForm] = useState<DraftCheck>(emptyCheck());
  const [checkError, setCheckError] = useState<string | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setName(initial.name);
      setDescription(initial.description);
      setScope(initial.scope);
      setDomain(initial.domain ?? (mode === 'USER' ? currentUser.domain : domainOptions[0]?.domain ?? ''));
      setStatus(initial.status);
      const mapped: DraftCheck[] = [...initial.items]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((i) => ({
          key: i.id,
          id: i.id,
          section: i.section,
          title: i.title,
          severity: i.severity || 'major',
          expected: i.expected || i.description || '',
          cadFetchers: i.cadFetchers ?? [],
        }));
      setChecks(mapped);
      if (mapped.length > 0) {
        setActiveKey(mapped[0].key);
        setForm(mapped[0]);
      } else {
        setActiveKey(null);
        setForm(emptyCheck());
      }
    } else {
      setName('');
      setDescription('');
      setScope(mode === 'ADMIN' ? 'STANDARD' : 'DOMAIN');
      setDomain(mode === 'USER' ? currentUser.domain : domainOptions[0]?.domain ?? '');
      setStatus('PUBLISHED');
      setChecks([]);
      setActiveKey(null);
      setForm(emptyCheck());
    }
    setCheckError(null);
    setMetaError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial?.id]);

  const startNewCheck = () => {
    setActiveKey(null);
    setForm(emptyCheck());
    setCheckError(null);
  };

  const selectCheck = (c: DraftCheck) => {
    setActiveKey(c.key);
    setForm({ ...c });
    setCheckError(null);
  };

  const saveCurrentCheck = () => {
    if (!form.section.trim()) return setCheckError('Enter a category (e.g. Title Block).');
    if (!form.title.trim()) return setCheckError('Enter the check title.');
    if (!form.severity.trim()) return setCheckError('Enter a severity (e.g. major, minor, critical).');
    if (!form.expected.trim()) return setCheckError('Enter the expected outcome.');
    setCheckError(null);

    const cleaned: DraftCheck = {
      ...form,
      section: form.section.trim(),
      title: form.title.trim(),
      severity: form.severity.trim(),
      expected: form.expected.trim(),
    };

    if (activeKey) {
      setChecks((prev) => prev.map((c) => (c.key === activeKey ? cleaned : c)));
      setForm(cleaned);
    } else {
      setChecks((prev) => [...prev, cleaned]);
      setActiveKey(cleaned.key);
      setForm(cleaned);
    }
  };

  const deleteCheck = (key: string) => {
    setChecks((prev) => {
      const next = prev.filter((c) => c.key !== key);
      if (activeKey === key) {
        if (next.length > 0) {
          setActiveKey(next[0].key);
          setForm({ ...next[0] });
        } else {
          setActiveKey(null);
          setForm(emptyCheck());
        }
      }
      return next;
    });
  };

  const handleSaveChecklist = () => {
    if (!name.trim()) return setMetaError('Give the checklist a name.');
    if (scope === 'DOMAIN' && !domain) return setMetaError('Select a domain for this checklist.');
    if (checks.length === 0) return setMetaError('Add at least one check before saving.');
    setMetaError(null);

    saveChecklist({
      ...(initial ? { id: initial.id } : {}),
      name: name.trim(),
      description: description.trim() || `${scope === 'STANDARD' ? 'Standard' : 'Domain'} checklist`,
      scope: mode === 'USER' ? 'DOMAIN' : scope,
      domain: (mode === 'USER' ? 'DOMAIN' : scope) === 'DOMAIN' ? (mode === 'USER' ? currentUser.domain : domain) : undefined,
      createdBy: initial?.createdBy ?? currentUser.id,
      createdByEmail: initial?.createdByEmail ?? currentUser.email,
      status: mode === 'USER' ? 'PUBLISHED' : status,
      items: checks.map((c, idx) => ({
        id: c.id ?? `ci_${Date.now()}_${idx}`,
        section: c.section,
        title: c.title,
        severity: c.severity,
        expected: c.expected,
        cadFetchers: c.cadFetchers,
        description: c.expected,
        sortOrder: idx + 1,
      })),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="2xl"
      title={initial ? `Edit ${initial.name}` : mode === 'USER' ? 'New domain checklist' : 'New checklist'}
      description={
        initial
          ? `Saving creates v${initial.version + 1}. Past runs keep the version they used.`
          : 'Configure checklist details, then add or edit checks side by side.'
      }
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <div className="text-[12px] text-fail">{metaError}</div>
          <div className="flex items-center gap-2">
            <button type="button" className={cls.btnSecondary} onClick={onClose}>
              Cancel
            </button>
            <button type="button" className={cls.btnPrimary} onClick={handleSaveChecklist}>
              {initial ? `Save as v${initial.version + 1}` : mode === 'USER' ? 'Publish checklist' : 'Create checklist'}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Compact metadata bar */}
        <div className="grid gap-3 rounded-lg border border-line bg-canvas/50 p-3.5 sm:grid-cols-12">
          <div className={mode === 'ADMIN' ? 'sm:col-span-4' : 'sm:col-span-5'}>
            <Field label="Checklist name" htmlFor="cb-name">
              <input
                id="cb-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Mechanical Drawing QC (ISO 128)"
                className={cls.input}
              />
            </Field>
          </div>
          <div className={mode === 'ADMIN' ? 'sm:col-span-4' : 'sm:col-span-7'}>
            <Field label="Description" htmlFor="cb-desc">
              <input
                id="cb-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary of when to use this checklist"
                className={cls.input}
              />
            </Field>
          </div>
          {mode === 'ADMIN' && (
            <>
              <div className="sm:col-span-2">
                <Field label="Scope" htmlFor="cb-scope">
                  <select id="cb-scope" value={scope} onChange={(e) => setScope(e.target.value as ChecklistScope)} className={cls.select}>
                    <option value="STANDARD">Standard</option>
                    <option value="DOMAIN">Domain</option>
                  </select>
                </Field>
              </div>
              <div className="sm:col-span-2">
                {scope === 'DOMAIN' ? (
                  <Field label="Domain" htmlFor="cb-domain">
                    <select id="cb-domain" value={domain} onChange={(e) => setDomain(e.target.value)} className={cls.select}>
                      {domainOptions.map((d) => (
                        <option key={d.id} value={d.domain}>
                          {d.domain}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : (
                  <Field label="Status" htmlFor="cb-status">
                    <select id="cb-status" value={status} onChange={(e) => setStatus(e.target.value as ChecklistStatus)} className={cls.select}>
                      <option value="PUBLISHED">Published</option>
                      <option value="DRAFT">Draft</option>
                    </select>
                  </Field>
                )}
              </div>
            </>
          )}
        </div>

        {/* Master-Detail split pane for Checks CRUD */}
        <div className="grid gap-4 lg:grid-cols-[310px_minmax(0,1fr)]">
          {/* Left pane: compact check list */}
          <div className="flex h-[430px] flex-col rounded-lg border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-ink-3">
                Checks ({checks.length})
              </span>
              <button
                type="button"
                onClick={startNewCheck}
                className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2.5 py-1 text-[12px] font-medium text-accent transition hover:bg-accent hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add check
              </button>
            </div>
            <div className="scroll-thin flex-1 divide-y divide-line overflow-y-auto">
              {checks.length === 0 ? (
                <div className="px-4 py-10 text-center text-[12px] text-ink-3">
                  No checks yet. Fill the form on the right and click <strong className="text-ink-2">Add to checklist</strong>.
                </div>
              ) : (
                checks.map((c, idx) => {
                  const selected = c.key === activeKey;
                  return (
                    <div
                      key={c.key}
                      onClick={() => selectCheck(c)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && selectCheck(c)}
                      className={`group flex cursor-pointer items-start justify-between gap-2 px-3.5 py-2.5 transition ${
                        selected ? 'bg-accent-soft/50' : 'hover:bg-canvas/60'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[11px] text-ink-4">{idx + 1}.</span>
                          <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-accent">
                            {c.section}
                          </span>
                          <span className="rounded bg-canvas px-1.5 py-px text-[10px] font-medium text-ink-3">
                            {c.severity}
                          </span>
                        </div>
                        <div className="mt-1 line-clamp-2 text-[12px] font-medium leading-4 text-ink">{c.title}</div>
                        {c.cadFetchers.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {c.cadFetchers.slice(0, 2).map((f) => (
                              <span key={f} className="rounded-full border border-line bg-white px-1.5 py-px text-[10px] text-ink-3">
                                {f}
                              </span>
                            ))}
                            {c.cadFetchers.length > 2 && (
                              <span className="text-[10px] text-ink-4">+{c.cadFetchers.length - 2}</span>
                            )}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete check ${idx + 1}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteCheck(c.key);
                        }}
                        className="rounded p-1 text-ink-4 opacity-70 transition hover:bg-fail-soft hover:text-fail group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right pane: 5-field check editor */}
          <div className="flex h-[430px] flex-col rounded-lg border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span className="text-[13px] font-semibold text-ink">
                {activeKey ? 'Edit check' : 'New check'}
              </span>
              {activeKey && (
                <button
                  type="button"
                  onClick={startNewCheck}
                  className="text-[12px] font-medium text-accent hover:underline"
                >
                  + Create another
                </button>
              )}
            </div>

            <div className="scroll-thin flex-1 space-y-3.5 overflow-y-auto p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Category" htmlFor="chk-cat">
                  <input
                    id="chk-cat"
                    value={form.section}
                    onChange={(e) => setForm((f) => ({ ...f, section: e.target.value }))}
                    placeholder="e.g. Title Block"
                    className={cls.input}
                  />
                </Field>
                <Field label="Severity" htmlFor="chk-sev">
                  <input
                    id="chk-sev"
                    value={form.severity}
                    onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value }))}
                    placeholder="e.g. major, minor, critical"
                    className={cls.input}
                  />
                </Field>
              </div>

              <Field label="Check" htmlFor="chk-title">
                <textarea
                  id="chk-title"
                  rows={2}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Verify that a title block is present on every sheet with PART NO and REV populated."
                  className={cls.textarea}
                />
              </Field>

              <Field label="Expected" htmlFor="chk-expected">
                <textarea
                  id="chk-expected"
                  rows={3}
                  value={form.expected}
                  onChange={(e) => setForm((f) => ({ ...f, expected: e.target.value }))}
                  placeholder="e.g. PASS if every sheet has a title block with PART NO and REV. FLAGGED if missing or blank."
                  className={cls.textarea}
                />
              </Field>

              <Field label="CAD Fetchers">
                <CadFetchersSelect
                  value={form.cadFetchers}
                  onChange={(cadFetchers) => setForm((f) => ({ ...f, cadFetchers }))}
                />
              </Field>

              {checkError && <p className="text-[12px] text-fail">{checkError}</p>}
            </div>

            <div className="flex items-center justify-between border-t border-line bg-canvas/40 px-4 py-2.5">
              {activeKey ? (
                <button
                  type="button"
                  onClick={() => deleteCheck(activeKey)}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-fail hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete check
                </button>
              ) : (
                <span className="text-[12px] text-ink-4">Fill the 5 fields and add to the list.</span>
              )}
              <button type="button" onClick={saveCurrentCheck} className={cls.btnPrimary}>
                {activeKey ? 'Update check' : 'Add to checklist'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
