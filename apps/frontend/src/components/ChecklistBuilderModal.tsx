import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Modal } from './ui/Modal';
import { Field } from './ui/Field';
import { cls } from './ui/styles';
import { CAD_FETCHER_OPTIONS } from '../data/mockData';
import type { Checklist, ChecklistItem, ChecklistStatus } from '../types';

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
/* Checklist details only (create / edit meta — no check items)        */
/* ------------------------------------------------------------------ */

interface ChecklistMetaModalProps {
  open: boolean;
  onClose: () => void;
  initial: Checklist | null;
  projectId: string;
  projectName?: string;
  mode: 'ADMIN' | 'USER';
  onSaved?: (checklist: Checklist) => void;
  /** After create, open the check-items editor for this checklist. */
  onManageChecks?: (checklist: Checklist) => void;
}

export const ChecklistMetaModal: React.FC<ChecklistMetaModalProps> = ({
  open,
  onClose,
  initial,
  projectId,
  projectName,
  mode,
  onSaved,
  onManageChecks,
}) => {
  const { projects, currentUser, saveChecklist } = useApp();
  const parentProject = projects.find((p) => p.id === (initial?.projectId ?? projectId));
  const inheritedScope = parentProject?.scope ?? (mode === 'USER' ? 'DOMAIN' : 'STANDARD');
  const inheritedDomain =
    inheritedScope === 'DOMAIN' ? parentProject?.domain ?? currentUser.domain : undefined;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ChecklistStatus>('DRAFT');
  const [error, setError] = useState<string | null>(null);
  const [pendingManage, setPendingManage] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setDescription(initial?.description ?? '');
    setStatus(initial?.status ?? (mode === 'USER' ? 'PUBLISHED' : 'DRAFT'));
    setError(null);
    setPendingManage(false);
  }, [open, initial?.id, mode]);

  const submit = (manageAfter: boolean) => {
    if (!name.trim()) return setError('Enter a checklist name.');
    setError(null);
    const saved = saveChecklist({
      ...(initial ? { id: initial.id } : {}),
      projectId: initial?.projectId ?? projectId,
      name: name.trim(),
      description:
        description.trim() ||
        `${inheritedScope === 'STANDARD' ? 'Standard' : 'Domain'} checklist`,
      scope: inheritedScope,
      domain: inheritedDomain,
      createdBy: initial?.createdBy ?? currentUser.id,
      createdByEmail: initial?.createdByEmail ?? currentUser.email,
      status: mode === 'USER' ? 'PUBLISHED' : status,
      items: initial?.items ?? [],
    });
    if (!saved) return;
    onSaved?.(saved);
    onClose();
    if (manageAfter && !initial) onManageChecks?.(saved);
  };

  const isNew = !initial;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={initial ? `Edit checklist details` : mode === 'USER' ? 'New domain checklist' : 'New checklist'}
      description={
        projectName
          ? `Project: ${projectName}. Check items are managed separately after the checklist exists.`
          : 'Create the checklist shell first. Add check items in a separate step.'
      }
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <p className="text-[12px] text-fail">{error}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={cls.btnSecondary} onClick={onClose}>
              Cancel
            </button>
            {isNew && onManageChecks && (
              <button
                type="button"
                className={cls.btnSecondary}
                disabled={pendingManage}
                onClick={() => {
                  setPendingManage(true);
                  submit(true);
                }}
              >
                Create & manage checks
              </button>
            )}
            <button
              type="button"
              className={cls.btnPrimary}
              onClick={() => submit(false)}
            >
              {initial ? 'Save details' : 'Create checklist'}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Checklist name" htmlFor="cl-meta-name">
          <input
            id="cl-meta-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Mechanical Drawing QC (ISO 128)"
            className={cls.input}
          />
        </Field>
        <Field label="Description" htmlFor="cl-meta-desc">
          <textarea
            id="cl-meta-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary of when to use this checklist"
            className={cls.textarea}
          />
        </Field>
        {mode === 'ADMIN' && (
          <Field label="Status" htmlFor="cl-meta-status">
            <select
              id="cl-meta-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ChecklistStatus)}
              className={cls.select}
            >
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </select>
          </Field>
        )}
        <div className="rounded-md border border-dashed border-line-strong bg-canvas/40 px-3.5 py-3 text-[12px] leading-5 text-ink-3">
          <span className="font-medium text-ink-2">Check items</span> are not part of this step.
          After create, use <span className="font-medium text-ink-2">Manage checks</span> on the
          checklist row to add or edit items.
        </div>
      </div>
    </Modal>
  );
};

/* ------------------------------------------------------------------ */
/* Check items editor (existing checklist only)                        */
/* ------------------------------------------------------------------ */

interface ChecklistBuilderModalProps {
  open: boolean;
  onClose: () => void;
  /** Existing checklist whose items are being managed. */
  checklist: Checklist;
  projectName?: string;
  mode: 'ADMIN' | 'USER';
}

export const ChecklistBuilderModal: React.FC<ChecklistBuilderModalProps> = ({
  open,
  onClose,
  checklist,
  projectName,
  mode,
}) => {
  const { currentUser, saveChecklist, getEffectivePolicy, checklists } = useApp();
  const live = checklists.find((c) => c.id === checklist.id) ?? checklist;
  const workspacePolicy =
    live.scope === 'DOMAIN' && live.domain
      ? getEffectivePolicy(live.domain, currentUser.overrides)
      : null;
  const maxItems = workspacePolicy?.maxItemsPerChecklist ?? -1;

  const [checks, setChecks] = useState<DraftCheck[]>([]);
  const atItemCap = maxItems !== -1 && checks.length >= maxItems;
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [form, setForm] = useState<DraftCheck>(emptyCheck());
  const [checkError, setCheckError] = useState<string | null>(null);

  const toDraft = (items: typeof live.items): DraftCheck[] =>
    [...items]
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

  useEffect(() => {
    if (!open) return;
    const mapped = toDraft(live.items);
    setChecks(mapped);
    if (mapped.length > 0) {
      setActiveKey(mapped[0].key);
      setForm(mapped[0]);
    } else {
      setActiveKey(null);
      setForm(emptyCheck());
    }
    setCheckError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, live.id]);

  const persistItems = (next: DraftCheck[], selectKey?: string | null) => {
    if (maxItems !== -1 && next.length > maxItems) {
      setCheckError(`This domain allows at most ${maxItems} items per checklist.`);
      return false;
    }
    const saved = saveChecklist({
      id: live.id,
      projectId: live.projectId,
      name: live.name,
      description: live.description,
      scope: live.scope,
      domain: live.domain,
      createdBy: live.createdBy,
      createdByEmail: live.createdByEmail,
      status: mode === 'USER' ? 'PUBLISHED' : live.status,
      items: next.map((c, idx) => ({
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
    if (!saved) return false;
    const mapped = toDraft(saved.items);
    setChecks(mapped);
    if (selectKey === null) {
      setActiveKey(null);
      setForm(emptyCheck());
    } else if (selectKey) {
      const found = mapped.find((c) => c.id === selectKey || c.key === selectKey);
      if (found) {
        setActiveKey(found.key);
        setForm(found);
      }
    } else if (mapped.length > 0) {
      setActiveKey(mapped[mapped.length - 1].key);
      setForm(mapped[mapped.length - 1]);
    } else {
      setActiveKey(null);
      setForm(emptyCheck());
    }
    return true;
  };

  const startNewCheck = () => {
    if (atItemCap) {
      setCheckError(`Item limit reached (${maxItems} max per checklist for this domain).`);
      return;
    }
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
    if (!activeKey && atItemCap) {
      return setCheckError(`Item limit reached (${maxItems} max per checklist for this domain).`);
    }
    setCheckError(null);

    const cleaned: DraftCheck = {
      ...form,
      id: form.id ?? `ci_${Date.now()}`,
      key: form.id ?? form.key,
      section: form.section.trim(),
      title: form.title.trim(),
      severity: form.severity.trim(),
      expected: form.expected.trim(),
    };

    const next = activeKey
      ? checks.map((c) => (c.key === activeKey ? { ...cleaned, key: cleaned.id ?? cleaned.key } : c))
      : [...checks, { ...cleaned, key: cleaned.id ?? cleaned.key }];

    persistItems(next, cleaned.id ?? cleaned.key);
  };

  const deleteCheck = (key: string) => {
    const next = checks.filter((c) => c.key !== key);
    const fallback = next[0]?.key ?? null;
    persistItems(next, fallback);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="2xl"
      title="Manage check items"
      description={
        projectName
          ? `${live.name} · ${projectName} · v${live.version} — each Save / Delete updates this checklist immediately.`
          : `${live.name} · v${live.version} — each Save / Delete updates this checklist immediately.`
      }
      footer={
        <div className="flex w-full items-center justify-end">
          <button type="button" className={cls.btnSecondary} onClick={onClose}>
            Done
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-canvas/50 px-3.5 py-2.5">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">Checklist</div>
            <div className="truncate text-[13px] font-medium text-ink">{live.name}</div>
          </div>
          <div className="text-[12px] text-ink-3">
            {checks.length} item{checks.length === 1 ? '' : 's'}
            {maxItems !== -1 ? ` · max ${maxItems}` : ''}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[310px_minmax(0,1fr)]">
          <div className="flex h-[430px] flex-col rounded-lg border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-ink-3">
                Checks ({checks.length}
                {maxItems !== -1 ? `/${maxItems}` : ''})
              </span>
              <button
                type="button"
                onClick={startNewCheck}
                disabled={atItemCap}
                title={atItemCap ? `Item limit reached (${maxItems} max)` : undefined}
                className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2.5 py-1 text-[12px] font-medium text-accent transition hover:bg-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-accent-soft disabled:hover:text-accent"
              >
                <Plus className="h-3.5 w-3.5" /> Add check
              </button>
            </div>
            <div className="scroll-thin flex-1 divide-y divide-line overflow-y-auto">
              {checks.length === 0 ? (
                <div className="px-4 py-10 text-center text-[12px] text-ink-3">
                  No check items yet. Fill the form on the right and click Save check.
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

          <div className="flex h-[430px] flex-col rounded-lg border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span className="text-[13px] font-semibold text-ink">
                {activeKey ? 'Edit check' : 'New check'}
              </span>
              {activeKey && (
                <button
                  type="button"
                  onClick={startNewCheck}
                  disabled={atItemCap}
                  title={atItemCap ? `Item limit reached (${maxItems} max)` : undefined}
                  className="text-[12px] font-medium text-accent hover:underline disabled:cursor-not-allowed disabled:opacity-50"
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
                <span className="text-[12px] text-ink-4">New item saves directly to this checklist.</span>
              )}
              <button type="button" onClick={saveCurrentCheck} className={cls.btnPrimary}>
                Save check
              </button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
