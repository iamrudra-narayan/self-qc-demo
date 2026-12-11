import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { Tabs } from '../../components/ui/Tabs';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { ChecklistBuilderModal } from '../../components/ChecklistBuilderModal';
import { cls } from '../../components/ui/styles';
import { formatDate, formatMb } from '../../lib/format';
import type { Checklist, SamplePdfFile } from '../../types';

type Tab = 'checklists' | 'samples';

export const AdminChecklistsPage: React.FC = () => {
  const { checklists, samplePdfs } = useApp();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>(params.get('tab') === 'samples' ? 'samples' : 'checklists');

  return (
    <div>
      <PageHeader
        breadcrumb="Policy"
        title="Checklists & samples"
        description="Maintain the checks users run against drawings, and the sample PDFs used in demos."
      />

      <Tabs
        label="Library sections"
        value={tab}
        onChange={setTab}
        items={[
          { key: 'checklists', label: 'Checklists', count: checklists.length },
          { key: 'samples', label: 'Sample drawings', count: samplePdfs.length },
        ]}
      />

      <div className="mt-6">{tab === 'checklists' ? <ChecklistsTab /> : <SamplesTab />}</div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const ChecklistsTab: React.FC = () => {
  const { checklists, togglePublishChecklist, deleteChecklist } = useApp();
  const [editing, setEditing] = useState<Checklist | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<Checklist | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const rows = [...checklists].sort((a, b) => a.scope.localeCompare(b.scope) || a.name.localeCompare(b.name));
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <section className={cls.card}>
      <div className={cls.cardHead}>
        <div>
          <h2 className={cls.cardTitle}>Checklist library</h2>
          <p className="mt-0.5 text-[12px] text-ink-3">Published checklists are available to users in their run wizard.</p>
        </div>
        <button type="button" className={cls.btnPrimary} onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> New checklist
        </button>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No checklists" description="Create a checklist to start running QC." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-line bg-canvas/50">
              <tr>
                <th className={cls.th}>Checklist</th>
                <th className={cls.th}>Scope</th>
                <th className={cls.th}>Checks</th>
                <th className={cls.th}>Version</th>
                <th className={cls.th}>Status</th>
                <th className={cls.th}>Updated</th>
                <th className={`${cls.th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {paged.map((c) => (
                <tr key={c.id} className="hover:bg-canvas/50">
                  <td className={cls.td}>
                    <div className="font-medium text-ink">{c.name}</div>
                    <div className="max-w-md truncate text-[12px] text-ink-3">
                      {c.scope === 'DOMAIN' ? `${c.domain} · ` : ''}
                      {c.description}
                    </div>
                  </td>
                  <td className={cls.td}>
                    <StatusPill value={c.scope} />
                  </td>
                  <td className={`${cls.td} font-mono tabular-nums`}>{c.items.length}</td>
                  <td className={`${cls.td} font-mono`}>v{c.version}</td>
                  <td className={cls.td}>
                    <StatusPill value={c.status} />
                  </td>
                  <td className={`${cls.td} whitespace-nowrap text-ink-3`}>{formatDate(c.updatedAt)}</td>
                  <td className={`${cls.td} whitespace-nowrap text-right`}>
                    <button type="button" onClick={() => setEditing(c)} className="mr-3 inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button type="button" onClick={() => togglePublishChecklist(c.id)} className="mr-3 text-[13px] font-medium text-ink-2 hover:text-ink">
                      {c.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button type="button" onClick={() => setToDelete(c)} className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-fail">
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={safePage}
        pageSize={pageSize}
        total={rows.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />

      <ChecklistBuilderModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        initial={editing === 'new' ? null : editing}
        mode="ADMIN"
      />

      <ConfirmModal
        open={toDelete !== null}
        tone="danger"
        title={`Delete "${toDelete?.name ?? ''}"?`}
        description="Users will no longer see this checklist. Completed runs keep their snapshot of the checks they ran."
        confirmLabel="Delete checklist"
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteChecklist(toDelete.id);
          setToDelete(null);
        }}
      />
    </section>
  );
};

/* ------------------------------------------------------------------ */

const SAMPLE_CATEGORIES = ['Mechanical', 'Electrical', 'Civil', 'Piping', 'Sheet metal', 'Other'];

const SamplesTab: React.FC = () => {
  const { samplePdfs, addSamplePdf, deleteSamplePdf } = useApp();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [preview, setPreview] = useState<SamplePdfFile | null>(null);
  const [toDelete, setToDelete] = useState<SamplePdfFile | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState(SAMPLE_CATEGORIES[0]);
  const [pages, setPages] = useState('1');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const totalPages = Math.max(1, Math.ceil(samplePdfs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = samplePdfs.slice((safePage - 1) * pageSize, safePage * pageSize);

  const reset = () => {
    setFile(null);
    setCategory(SAMPLE_CATEGORIES[0]);
    setPages('1');
    setDescription('');
    setError(null);
  };

  const upload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return setError('Choose a PDF file to upload.');
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') return setError('Only PDF files are accepted.');
    const pageCount = Number(pages);
    if (!Number.isInteger(pageCount) || pageCount < 1) return setError('Enter the number of pages (1 or more).');
    addSamplePdf({
      fileName: file.name,
      category,
      sizeMb: Number((file.size / 1048576).toFixed(2)),
      pages: pageCount,
      description: description.trim() || `${category} drawing`,
    });
    setUploadOpen(false);
    reset();
  };

  return (
    <section className={cls.card}>
      <div className={cls.cardHead}>
        <div>
          <h2 className={cls.cardTitle}>Sample drawings</h2>
          <p className="mt-0.5 text-[12px] text-ink-3">Shown to users in the run wizard so they can try a check without their own files.</p>
        </div>
        <button
          type="button"
          className={cls.btnPrimary}
          onClick={() => {
            reset();
            setUploadOpen(true);
          }}
        >
          <Upload className="h-4 w-4" /> Upload PDF
        </button>
      </div>

      {samplePdfs.length === 0 ? (
        <EmptyState title="No sample drawings" description="Upload a PDF so users can try a run." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-line bg-canvas/50">
              <tr>
                <th className={cls.th}>File</th>
                <th className={cls.th}>Category</th>
                <th className={cls.th}>Pages</th>
                <th className={cls.th}>Size</th>
                <th className={cls.th}>Uploaded</th>
                <th className={`${cls.th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {paged.map((p) => (
                <tr key={p.id} className="hover:bg-canvas/50">
                  <td className={cls.td}>
                    <div className="font-mono text-[12px] font-medium text-ink">{p.fileName}</div>
                    <div className="text-[12px] text-ink-3">{p.description}</div>
                  </td>
                  <td className={cls.td}>{p.category}</td>
                  <td className={`${cls.td} font-mono tabular-nums`}>{p.pages}</td>
                  <td className={`${cls.td} font-mono tabular-nums`}>{formatMb(p.sizeMb)}</td>
                  <td className={cls.td}>
                    <div className="whitespace-nowrap text-ink-2">{formatDate(p.uploadedAt)}</div>
                    <div className="text-[12px] text-ink-3">{p.uploadedBy}</div>
                  </td>
                  <td className={`${cls.td} whitespace-nowrap text-right`}>
                    <button type="button" onClick={() => setPreview(p)} className="mr-3 inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </button>
                    <button type="button" onClick={() => setToDelete(p)} className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-fail">
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={safePage}
        pageSize={pageSize}
        total={samplePdfs.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload sample drawing"
        description="PDF only. Users see this file in the sample list on the run page."
        size="md"
        footer={
          <>
            <button type="button" className={cls.btnSecondary} onClick={() => setUploadOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="sample-upload" className={cls.btnPrimary}>
              Upload
            </button>
          </>
        }
      >
        <form id="sample-upload" onSubmit={upload} noValidate className="space-y-5">
          <Field label="PDF file" htmlFor="sample-file" error={error}>
            <input
              id="sample-file"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setError(null);
              }}
              className="block w-full text-[13px] text-ink-2 file:mr-3 file:h-9 file:rounded-md file:border file:border-line-strong file:bg-white file:px-3.5 file:text-[13px] file:font-medium file:text-ink-2 hover:file:bg-canvas"
            />
            {file && (
              <p className="mt-2 font-mono text-[12px] text-ink-3">
                {file.name} · {formatMb(Number((file.size / 1048576).toFixed(2)))}
              </p>
            )}
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Category" htmlFor="sample-cat">
              <select id="sample-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={cls.select}>
                {SAMPLE_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Pages" htmlFor="sample-pages">
              <input id="sample-pages" type="number" min={1} value={pages} onChange={(e) => setPages(e.target.value)} className={`${cls.input} font-mono`} />
            </Field>
          </div>
          <Field label="Description" htmlFor="sample-desc" hint="Optional. Shown under the file name.">
            <input id="sample-desc" value={description} onChange={(e) => setDescription(e.target.value)} className={cls.input} />
          </Field>
        </form>
      </Modal>

      <Modal
        open={preview !== null}
        onClose={() => setPreview(null)}
        title={preview?.fileName ?? ''}
        description="Schematic preview. The production viewer renders the actual PDF sheet."
        size="xl"
        footer={
          <button type="button" className={cls.btnSecondary} onClick={() => setPreview(null)}>
            Close
          </button>
        }
      >
        {preview && (
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_220px]">
            <div className="flex aspect-[1.414] items-center justify-center rounded-md border border-line bg-canvas p-4">
              <SchematicSheet title={preview.description} />
            </div>
            <dl className="space-y-3 text-[13px]">
              <Row label="Category" value={preview.category} />
              <Row label="Pages" value={String(preview.pages)} mono />
              <Row label="Size" value={formatMb(preview.sizeMb)} mono />
              <Row label="Uploaded by" value={preview.uploadedBy} />
              <Row label="Uploaded" value={formatDate(preview.uploadedAt)} />
            </dl>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={toDelete !== null}
        tone="danger"
        title={`Delete ${toDelete?.fileName ?? ''}?`}
        description="The sample is removed from the run wizard. Runs that used it keep their file records."
        confirmLabel="Delete sample"
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteSamplePdf(toDelete.id);
          setToDelete(null);
        }}
      />
    </section>
  );
};

const Row: React.FC<{ label: string; value: string; mono?: boolean }> = ({ label, value, mono }) => (
  <div className="flex items-start justify-between gap-3 border-b border-line pb-2.5">
    <dt className="text-ink-3">{label}</dt>
    <dd className={`text-right font-medium text-ink ${mono ? 'font-mono tabular-nums' : ''}`}>{value}</dd>
  </div>
);

const SchematicSheet: React.FC<{ title: string }> = ({ title }) => (
  <svg viewBox="0 0 400 283" className="h-full w-full" role="img" aria-label="Schematic drawing preview">
    <rect x="8" y="8" width="384" height="267" fill="#FFFFFF" stroke="#111317" strokeWidth="1.5" />
    <rect x="16" y="16" width="368" height="251" fill="none" stroke="#CBD1D9" strokeWidth="0.8" />
    <circle cx="200" cy="130" r="70" fill="none" stroke="#3A404A" strokeWidth="1" />
    <circle cx="200" cy="130" r="40" fill="none" stroke="#3A404A" strokeWidth="0.8" strokeDasharray="4 3" />
    <line x1="60" y1="130" x2="340" y2="130" stroke="#98A2B3" strokeWidth="0.6" strokeDasharray="10 3 2 3" />
    <line x1="200" y1="40" x2="200" y2="220" stroke="#98A2B3" strokeWidth="0.6" strokeDasharray="10 3 2 3" />
    <rect x="30" y="30" width="60" height="30" fill="none" stroke="#3A404A" strokeWidth="0.8" />
    <line x1="30" y1="200" x2="150" y2="200" stroke="#667085" strokeWidth="0.8" />
    <line x1="30" y1="195" x2="30" y2="205" stroke="#667085" strokeWidth="0.8" />
    <line x1="150" y1="195" x2="150" y2="205" stroke="#667085" strokeWidth="0.8" />
    <text x="90" y="194" textAnchor="middle" fontSize="8" fill="#667085" fontFamily="monospace">120.00</text>
    <rect x="250" y="196" width="134" height="62" fill="#FFFFFF" stroke="#111317" strokeWidth="0.8" />
    <line x1="250" y1="212" x2="384" y2="212" stroke="#111317" strokeWidth="0.6" />
    <line x1="250" y1="228" x2="384" y2="228" stroke="#111317" strokeWidth="0.6" />
    <line x1="318" y1="196" x2="318" y2="258" stroke="#111317" strokeWidth="0.6" />
    <text x="256" y="209" fontSize="7" fill="#111317" fontFamily="sans-serif" fontWeight="600">{title.slice(0, 26)}</text>
    <text x="256" y="225" fontSize="6" fill="#667085" fontFamily="monospace">REV A</text>
    <text x="324" y="225" fontSize="6" fill="#667085" fontFamily="monospace">1:2</text>
    <text x="256" y="250" fontSize="6" fill="#667085" fontFamily="monospace">SHEET 1 OF 1</text>
  </svg>
);
