import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronRight, Eye, FolderKanban, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { Tabs } from '../../components/ui/Tabs';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { ChecklistBuilderModal, ChecklistMetaModal } from '../../components/ChecklistBuilderModal';
import { cls } from '../../components/ui/styles';
import { formatDate, formatMb } from '../../lib/format';
import type { Checklist, ChecklistScope, Project, SamplePdfFile } from '../../types';

type Tab = 'checklists' | 'samples';

export const AdminChecklistsPage: React.FC = () => {
  const { projects, checklists, samplePdfs } = useApp();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>(params.get('tab') === 'samples' ? 'samples' : 'checklists');

  return (
    <div>
      <PageHeader
        breadcrumb="Policy"
        title="Projects, checklists & samples"
        description="Manage the Project → Checklist → CheckItems hierarchy and sample drawings per checklist."
      />

      <Tabs
        label="Library sections"
        value={tab}
        onChange={setTab}
        items={[
          { key: 'checklists', label: `Projects & checklists`, count: checklists.length },
          { key: 'samples', label: 'Sample drawings', count: samplePdfs.length },
        ]}
      />

      <div className="mt-6">
        {tab === 'checklists' ? <ProjectsChecklistsTab projectCount={projects.length} /> : <SamplesTab />}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Project Create / Edit Modal                                         */
/* ------------------------------------------------------------------ */

const ProjectModal: React.FC<{
  open: boolean;
  onClose: () => void;
  initial: Project | null;
  onSaved?: (project: Project) => void;
}> = ({ open, onClose, initial, onSaved }) => {
  const { domains, currentUser, saveProject } = useApp();
  const domainOptions = domains.filter((d) => d.domain !== '*');

  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [scope, setScope] = useState<ChecklistScope>(initial?.scope ?? 'STANDARD');
  const [domain, setDomain] = useState(initial?.domain ?? domainOptions[0]?.domain ?? '');
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setDescription(initial?.description ?? '');
    setScope(initial?.scope ?? 'STANDARD');
    setDomain(initial?.domain ?? domainOptions[0]?.domain ?? '');
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial?.id]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Enter a project name.');
    if (scope === 'DOMAIN' && !domain) return setError('Select a domain for this project.');
    const saved = saveProject({
      ...(initial ? { id: initial.id } : {}),
      name: name.trim(),
      description: description.trim() || `${scope === 'STANDARD' ? 'Standard' : 'Domain'} QC project`,
      scope,
      domain: scope === 'DOMAIN' ? domain : undefined,
      createdBy: initial?.createdBy ?? currentUser.id,
      createdByEmail: initial?.createdByEmail ?? currentUser.email,
    });
    if (!saved) return;
    onSaved?.(saved);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={initial ? `Edit ${initial.name}` : 'New project'}
      description="Projects group related checklists, check items, sample drawings and QC runs."
      footer={
        <>
          <button type="button" className={cls.btnSecondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="admin-project-form" className={cls.btnPrimary}>
            {initial ? 'Save project' : 'Create project'}
          </button>
        </>
      }
    >
      <form id="admin-project-form" onSubmit={submit} noValidate className="space-y-4">
        <Field label="Project name" htmlFor="proj-name" error={error}>
          <input
            id="proj-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Mechanical Assembly QC"
            className={cls.input}
          />
        </Field>
        <Field label="Description" htmlFor="proj-desc">
          <textarea
            id="proj-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary of the drawings covered by this project"
            className={cls.textarea}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Scope" htmlFor="proj-scope">
            <select id="proj-scope" value={scope} onChange={(e) => setScope(e.target.value as ChecklistScope)} className={cls.select}>
              <option value="STANDARD">Standard (all domains)</option>
              <option value="DOMAIN">Domain only</option>
            </select>
          </Field>
          {scope === 'DOMAIN' && (
            <Field label="Domain" htmlFor="proj-domain">
              <select id="proj-domain" value={domain} onChange={(e) => setDomain(e.target.value)} className={cls.select}>
                {domainOptions.map((d) => (
                  <option key={d.id} value={d.domain}>
                    {d.domain}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
      </form>
    </Modal>
  );
};

/* ------------------------------------------------------------------ */
/* Tab 1: Project -> Checklists -> CheckItems                          */
/* ------------------------------------------------------------------ */

const ProjectsChecklistsTab: React.FC<{ projectCount: number }> = () => {
  const { projects, checklists, togglePublishChecklist, deleteChecklist, deleteProject } = useApp();
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id ?? '');
  const [projectModal, setProjectModal] = useState<Project | 'new' | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [checklistMeta, setChecklistMeta] = useState<Checklist | 'new' | null>(null);
  const [checklistItems, setChecklistItems] = useState<Checklist | null>(null);
  const [checklistToDelete, setChecklistToDelete] = useState<Checklist | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const sortedProjects = useMemo(
    () => [...projects].sort((a, b) => a.scope.localeCompare(b.scope) || a.name.localeCompare(b.name)),
    [projects]
  );

  const activeProject = sortedProjects.find((p) => p.id === selectedProjectId) ?? sortedProjects[0] ?? null;

  const projectChecklists = useMemo(
    () =>
      activeProject
        ? checklists
            .filter((c) => c.projectId === activeProject.id)
            .sort((a, b) => a.name.localeCompare(b.name))
        : [],
    [checklists, activeProject]
  );

  const totalPages = Math.max(1, Math.ceil(projectChecklists.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = projectChecklists.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="grid gap-5 lg:grid-cols-[290px_minmax(0,1fr)]">
      {/* Level 1: Projects */}
      <section className={`${cls.card} self-start`}>
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-accent" />
            <h2 className={cls.cardTitle}>Projects</h2>
            <span className="font-mono text-[12px] text-ink-4">({sortedProjects.length})</span>
          </div>
          <button
            type="button"
            onClick={() => setProjectModal('new')}
            className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2.5 py-1 text-[12px] font-medium text-accent transition hover:bg-accent hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" /> New
          </button>
        </div>

        {sortedProjects.length === 0 ? (
          <EmptyState title="No projects" description="Create a project to organize checklists." />
        ) : (
          <ul className="divide-y divide-line">
            {sortedProjects.map((p) => {
              const isSelected = activeProject?.id === p.id;
              const clCount = checklists.filter((c) => c.projectId === p.id).length;
              return (
                <li
                  key={p.id}
                  onClick={() => {
                    setSelectedProjectId(p.id);
                    setPage(1);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setSelectedProjectId(p.id);
                      setPage(1);
                    }
                  }}
                  className={`group cursor-pointer px-4 py-3 transition ${
                    isSelected ? 'bg-accent-soft/50' : 'hover:bg-canvas/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className={`truncate text-[13px] font-semibold ${isSelected ? 'text-accent' : 'text-ink'}`}>
                        {p.name}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-3">
                        <StatusPill value={p.scope} />
                        {p.domain && <span className="truncate font-mono">{p.domain}</span>}
                      </div>
                      <div className="mt-1.5 font-mono text-[11px] text-ink-4">
                        {clCount} checklist{clCount === 1 ? '' : 's'}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        aria-label={`Edit ${p.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setProjectModal(p);
                        }}
                        className="rounded p-1 text-ink-4 opacity-70 hover:bg-white hover:text-ink group-hover:opacity-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${p.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setProjectToDelete(p);
                        }}
                        className="rounded p-1 text-ink-4 opacity-70 hover:bg-fail-soft hover:text-fail group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Level 2 & 3: Checklists -> CheckItems */}
      <section className={`${cls.card} min-w-0 self-start`}>
        {!activeProject ? (
          <EmptyState title="Select a project" description="Choose or create a project on the left to manage its checklists." />
        ) : (
          <>
            <div className={cls.cardHead}>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-3">
                  <span>Projects</span>
                  <ChevronRight className="h-3 w-3" />
                  <span className="truncate text-ink-2">{activeProject.name}</span>
                  <ChevronRight className="h-3 w-3" />
                  <span className="text-accent">Checklists</span>
                </div>
                <h2 className="mt-0.5 text-[15px] font-semibold text-ink">{activeProject.name}</h2>
                <p className="mt-0.5 text-[12px] text-ink-3">{activeProject.description}</p>
              </div>
              <button type="button" className={cls.btnPrimary} onClick={() => setChecklistMeta('new')}>
                <Plus className="h-4 w-4" /> New checklist
              </button>
            </div>

            {projectChecklists.length === 0 ? (
              <EmptyState
                title="No checklists in this project"
                description="Create a checklist first, then manage its check items separately."
                action={
                  <button type="button" className={cls.btnPrimary} onClick={() => setChecklistMeta('new')}>
                    <Plus className="h-4 w-4" /> New checklist
                  </button>
                }
              />
            ) : (
              <div className="scroll-thin max-h-[460px] overflow-auto">
                <table className="w-full border-collapse">
                  <thead className="sticky top-0 z-10 border-b border-line bg-canvas">
                    <tr>
                      <th className={cls.th}>Checklist</th>
                      <th className={cls.th}>Check items</th>
                      <th className={cls.th}>Version</th>
                      <th className={cls.th}>Status</th>
                      <th className={cls.th}>Updated</th>
                      <th className={`${cls.th} sticky right-0 z-20 border-l border-line bg-canvas text-right`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {paged.map((c) => (
                      <tr key={c.id} className="group hover:bg-canvas/50">
                        <td className={cls.td}>
                          <div className="font-medium text-ink">{c.name}</div>
                          <div className="max-w-md truncate text-[12px] text-ink-3">{c.description}</div>
                        </td>
                        <td className={`${cls.td} font-mono tabular-nums`}>{c.items.length}</td>
                        <td className={`${cls.td} font-mono`}>v{c.version}</td>
                        <td className={cls.td}>
                          <StatusPill value={c.status} />
                        </td>
                        <td className={`${cls.td} whitespace-nowrap text-ink-3`}>{formatDate(c.updatedAt)}</td>
                        <td className={`${cls.td} sticky right-0 z-10 whitespace-nowrap border-l border-line bg-white text-right group-hover:bg-canvas/50`}>
                          <button
                            type="button"
                            onClick={() => setChecklistMeta(c)}
                            className="mr-3 inline-flex items-center gap-1 text-[13px] font-medium text-ink-2 hover:text-ink"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit details
                          </button>
                          <button
                            type="button"
                            onClick={() => setChecklistItems(c)}
                            className="mr-3 inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline"
                          >
                            Manage checks
                          </button>
                          <button
                            type="button"
                            onClick={() => togglePublishChecklist(c.id)}
                            className="mr-3 text-[13px] font-medium text-ink-2 hover:text-ink"
                          >
                            {c.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setChecklistToDelete(c)}
                            className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-fail"
                          >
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
              total={projectChecklists.length}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </section>

      <ProjectModal
        open={projectModal !== null}
        onClose={() => setProjectModal(null)}
        initial={projectModal === 'new' ? null : projectModal}
        onSaved={(saved) => setSelectedProjectId(saved.id)}
      />

      {activeProject && (
        <>
          <ChecklistMetaModal
            open={checklistMeta !== null}
            onClose={() => setChecklistMeta(null)}
            initial={checklistMeta === 'new' ? null : checklistMeta}
            projectId={activeProject.id}
            projectName={activeProject.name}
            mode="ADMIN"
            onManageChecks={(created) => setChecklistItems(created)}
          />
          {checklistItems && (
            <ChecklistBuilderModal
              open
              onClose={() => setChecklistItems(null)}
              checklist={checklists.find((c) => c.id === checklistItems.id) ?? checklistItems}
              projectName={activeProject.name}
              mode="ADMIN"
            />
          )}
        </>
      )}

      <ConfirmModal
        open={projectToDelete !== null}
        tone="danger"
        title={`Delete project "${projectToDelete?.name ?? ''}"?`}
        description="This removes the project along with its checklists and sample drawings. Completed QC runs keep their historical records."
        confirmLabel="Delete project"
        onClose={() => setProjectToDelete(null)}
        onConfirm={() => {
          if (projectToDelete) deleteProject(projectToDelete.id);
          setProjectToDelete(null);
        }}
      />

      <ConfirmModal
        open={checklistToDelete !== null}
        tone="danger"
        title={`Delete "${checklistToDelete?.name ?? ''}"?`}
        description="Users will no longer see this checklist. Completed runs keep their snapshot of the checks they ran."
        confirmLabel="Delete checklist"
        onClose={() => setChecklistToDelete(null)}
        onConfirm={() => {
          if (checklistToDelete) deleteChecklist(checklistToDelete.id);
          setChecklistToDelete(null);
        }}
      />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Tab 2: Project -> Checklist -> Sample Drawings                      */
/* ------------------------------------------------------------------ */

const SAMPLE_CATEGORIES = ['Mechanical', 'Electrical', 'Civil', 'Piping', 'Sheet metal', 'Other'];

const SamplesTab: React.FC = () => {
  const { projects, checklists, samplePdfs, addSamplePdf, deleteSamplePdf } = useApp();
  const [filterProjectId, setFilterProjectId] = useState<string>('ALL');
  const [filterChecklistId, setFilterChecklistId] = useState<string>('ALL');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [preview, setPreview] = useState<SamplePdfFile | null>(null);
  const [toDelete, setToDelete] = useState<SamplePdfFile | null>(null);

  // Upload form state
  const [uploadProjectId, setUploadProjectId] = useState<string>(projects[0]?.id ?? '');
  const [uploadChecklistId, setUploadChecklistId] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState(SAMPLE_CATEGORIES[0]);
  const [pages, setPages] = useState('1');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filterChecklists = useMemo(
    () => (filterProjectId === 'ALL' ? checklists : checklists.filter((c) => c.projectId === filterProjectId)),
    [checklists, filterProjectId]
  );

  const uploadChecklists = useMemo(
    () => checklists.filter((c) => c.projectId === uploadProjectId),
    [checklists, uploadProjectId]
  );

  const rows = useMemo(
    () =>
      samplePdfs.filter((s) => {
        const matchProj = filterProjectId === 'ALL' || s.projectId === filterProjectId;
        const matchCl = filterChecklistId === 'ALL' || s.checklistId === filterChecklistId;
        return matchProj && matchCl;
      }),
    [samplePdfs, filterProjectId, filterChecklistId]
  );

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const projectName = (id: string) => projects.find((p) => p.id === id)?.name ?? '—';
  const checklistName = (id: string) => checklists.find((c) => c.id === id)?.name ?? '—';

  const openUpload = () => {
    const defaultProj = filterProjectId !== 'ALL' ? filterProjectId : projects[0]?.id ?? '';
    const projLists = checklists.filter((c) => c.projectId === defaultProj);
    const defaultCl =
      filterChecklistId !== 'ALL' && projLists.some((c) => c.id === filterChecklistId)
        ? filterChecklistId
        : projLists[0]?.id ?? '';
    setUploadProjectId(defaultProj);
    setUploadChecklistId(defaultCl);
    setFile(null);
    setCategory(SAMPLE_CATEGORIES[0]);
    setPages('1');
    setDescription('');
    setError(null);
    setUploadOpen(true);
  };

  const upload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadProjectId) return setError('Select a project.');
    if (!uploadChecklistId) return setError('Select a checklist under this project.');
    if (!file) return setError('Choose a PDF file to upload.');
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') return setError('Only PDF files are accepted.');
    const pageCount = Number(pages);
    if (!Number.isInteger(pageCount) || pageCount < 1) return setError('Enter the number of pages (1 or more).');
    addSamplePdf({
      projectId: uploadProjectId,
      checklistId: uploadChecklistId,
      fileName: file.name,
      category,
      sizeMb: Number((file.size / 1048576).toFixed(2)),
      pages: pageCount,
      description: description.trim() || `${category} drawing`,
    });
    setUploadOpen(false);
  };

  return (
    <section className={cls.card}>
      <div className={cls.cardHead}>
        <div>
          <h2 className={cls.cardTitle}>Sample drawings (Project → Checklist → Samples)</h2>
          <p className="mt-0.5 text-[12px] text-ink-3">Each sample PDF is linked to a project and checklist for guided demo runs.</p>
        </div>
        <button type="button" className={cls.btnPrimary} onClick={openUpload}>
          <Upload className="h-4 w-4" /> Upload PDF
        </button>
      </div>

      {/* Hierarchy filter bar */}
      <div className="flex flex-wrap items-center gap-3 border-b border-line bg-canvas/40 px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-medium text-ink-3">Project</span>
          <select
            aria-label="Filter samples by project"
            value={filterProjectId}
            onChange={(e) => {
              setFilterProjectId(e.target.value);
              setFilterChecklistId('ALL');
              setPage(1);
            }}
            className={`${cls.select} w-56`}
          >
            <option value="ALL">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <ChevronRight className="h-4 w-4 text-ink-4" />
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-medium text-ink-3">Checklist</span>
          <select
            aria-label="Filter samples by checklist"
            value={filterChecklistId}
            onChange={(e) => {
              setFilterChecklistId(e.target.value);
              setPage(1);
            }}
            className={`${cls.select} w-64`}
          >
            <option value="ALL">All checklists</option>
            {filterChecklists.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No sample drawings for this selection"
          description="Upload a sample PDF or choose another project/checklist."
        />
      ) : (
        <div className="scroll-thin max-h-[460px] overflow-auto">
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-10 border-b border-line bg-canvas">
              <tr>
                <th className={cls.th}>File</th>
                <th className={cls.th}>Project → Checklist</th>
                <th className={cls.th}>Category</th>
                <th className={cls.th}>Pages</th>
                <th className={cls.th}>Size</th>
                <th className={cls.th}>Uploaded</th>
                <th className={`${cls.th} sticky right-0 z-20 border-l border-line bg-canvas text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {paged.map((p) => (
                <tr key={p.id} className="group hover:bg-canvas/50">
                  <td className={cls.td}>
                    <div className="font-mono text-[12px] font-medium text-ink">{p.fileName}</div>
                    <div className="text-[12px] text-ink-3">{p.description}</div>
                  </td>
                  <td className={cls.td}>
                    <div className="text-[12px] font-semibold text-ink">{projectName(p.projectId)}</div>
                    <div className="max-w-[220px] truncate text-[12px] text-ink-3">{checklistName(p.checklistId)}</div>
                  </td>
                  <td className={cls.td}>{p.category}</td>
                  <td className={`${cls.td} font-mono tabular-nums`}>{p.pages}</td>
                  <td className={`${cls.td} font-mono tabular-nums`}>{formatMb(p.sizeMb)}</td>
                  <td className={cls.td}>
                    <div className="whitespace-nowrap text-ink-2">{formatDate(p.uploadedAt)}</div>
                    <div className="text-[12px] text-ink-3">{p.uploadedBy}</div>
                  </td>
                  <td className={`${cls.td} sticky right-0 z-10 whitespace-nowrap border-l border-line bg-white text-right group-hover:bg-canvas/50`}>
                    <button
                      type="button"
                      onClick={() => setPreview(p)}
                      className="mr-3 inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline"
                    >
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(p)}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-fail"
                    >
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

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload sample drawing"
        description="PDF only. Assign the sample to a Project and Checklist."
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
        <form id="sample-upload" onSubmit={upload} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Project" htmlFor="sample-proj">
              <select
                id="sample-proj"
                value={uploadProjectId}
                onChange={(e) => {
                  const nextProj = e.target.value;
                  setUploadProjectId(nextProj);
                  const firstCl = checklists.find((c) => c.projectId === nextProj)?.id ?? '';
                  setUploadChecklistId(firstCl);
                }}
                className={cls.select}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Checklist" htmlFor="sample-cl">
              <select
                id="sample-cl"
                value={uploadChecklistId}
                onChange={(e) => setUploadChecklistId(e.target.value)}
                className={cls.select}
              >
                {uploadChecklists.length === 0 ? (
                  <option value="">No checklists in project</option>
                ) : (
                  uploadChecklists.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))
                )}
              </select>
            </Field>
          </div>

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
          <div className="grid gap-4 sm:grid-cols-2">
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
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_240px]">
            <div className="flex aspect-[1.414] items-center justify-center rounded-md border border-line bg-canvas p-4">
              <SchematicSheet title={preview.description} />
            </div>
            <dl className="space-y-3 text-[13px]">
              <Row label="Project" value={projectName(preview.projectId)} />
              <Row label="Checklist" value={checklistName(preview.checklistId)} />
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
    <dt className="shrink-0 text-ink-3">{label}</dt>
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
