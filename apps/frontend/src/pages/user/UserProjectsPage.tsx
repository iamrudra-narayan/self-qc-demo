import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FolderKanban, Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { Modal } from '../../components/ui/Modal';
import { Field } from '../../components/ui/Field';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { cls } from '../../components/ui/styles';
import { formatDate } from '../../lib/format';
import type { Project } from '../../types';

export const UserProjectsPage: React.FC = () => {
  const { projects, checklists, qcRuns, currentUser, getEffectivePolicy, saveProject, deleteProject } = useApp();
  const policy = getEffectivePolicy(currentUser.domain, currentUser.overrides);
  const canCreate = policy.canCreateChecklist && !policy.blocked;

  const standard = projects.filter((p) => p.scope === 'STANDARD');
  const domainProjects = projects.filter((p) => p.scope === 'DOMAIN' && p.domain === currentUser.domain);
  const atProjectCap = policy.maxProjects !== -1 && domainProjects.length >= policy.maxProjects;
  const canCreateProject = canCreate && !atProjectCap;

  const [editing, setEditing] = useState<Project | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<Project | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!editing) return;
    if (editing === 'new') {
      setName('');
      setDescription('');
    } else {
      setName(editing.name);
      setDescription(editing.description);
    }
    setError(null);
  }, [editing]);

  const submitProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Enter a project name.');
    const saved = saveProject({
      ...(editing && editing !== 'new' ? { id: editing.id } : {}),
      name: name.trim(),
      description: description.trim() || `Domain project for ${currentUser.domain}`,
      scope: 'DOMAIN',
      domain: currentUser.domain,
      createdBy: editing && editing !== 'new' ? editing.createdBy : currentUser.id,
      createdByEmail: editing && editing !== 'new' ? editing.createdByEmail : currentUser.email,
    });
    if (saved) setEditing(null);
  };

  const countChecklists = (projectId: string) =>
    checklists.filter(
      (c) =>
        c.projectId === projectId &&
        c.status === 'PUBLISHED' &&
        (c.scope === 'STANDARD' || (c.scope === 'DOMAIN' && c.domain === currentUser.domain))
    ).length;

  const countRuns = (projectId: string) =>
    qcRuns.filter((r) => r.projectId === projectId && r.userId === currentUser.id).length;

  return (
    <div>
      <PageHeader
        breadcrumb="Workspace"
        title="Projects"
        description="Open a project to manage its checklists, run PDF QC checks, and view run history."
        actions={
          <button
            type="button"
            className={cls.btnPrimary}
            disabled={!canCreateProject}
            title={
              !canCreate
                ? 'Project & checklist creation is turned off for your account'
                : atProjectCap
                  ? `Project limit reached (${policy.maxProjects} max)`
                  : undefined
            }
            onClick={() => setEditing('new')}
          >
            <Plus className="h-4 w-4" /> New project
          </button>
        }
      />

      {!canCreate && (
        <div className="mb-6 flex items-start gap-2.5 rounded-md border border-line bg-white px-4 py-3 text-[13px] text-ink-2">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" />
          <span>
            Creating custom projects and checklists is turned off for {currentUser.domain}. You can still open any standard or shared project to run QC checks.
          </span>
        </div>
      )}
      {canCreate && atProjectCap && (
        <div className="mb-6 flex items-start gap-2.5 rounded-md border border-line bg-white px-4 py-3 text-[13px] text-ink-2">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" />
          <span>
            Domain project limit reached for {currentUser.domain} ({domainProjects.length}/
            {policy.maxProjects}). Contact an admin to raise the cap.
          </span>
        </div>
      )}

      <ProjectGroup
        title="Standard projects"
        description="Maintained by Technosoft. Available to every domain."
        items={standard}
        countChecklists={countChecklists}
        countRuns={countRuns}
      />

      <div className="mt-8">
        <ProjectGroup
          title="Domain projects"
          description={`Shared within ${currentUser.domain}.`}
          items={domainProjects}
          countChecklists={countChecklists}
          countRuns={countRuns}
          onEdit={canCreate ? (p) => setEditing(p) : undefined}
          onDelete={canCreate ? setToDelete : undefined}
          emptyAction={
            canCreateProject ? (
              <button type="button" className={cls.btnPrimary} onClick={() => setEditing('new')}>
                <Plus className="h-4 w-4" /> Create your first project
              </button>
            ) : undefined
          }
        />
      </div>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        size="md"
        title={editing && editing !== 'new' ? `Edit ${editing.name}` : 'New domain project'}
        description={`Shared with everyone in ${currentUser.domain}.`}
        footer={
          <>
            <button type="button" className={cls.btnSecondary} onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" form="user-project-form" className={cls.btnPrimary}>
              {editing && editing !== 'new' ? 'Save project' : 'Create project'}
            </button>
          </>
        }
      >
        <form id="user-project-form" onSubmit={submitProject} noValidate className="space-y-4">
          <Field label="Project name" htmlFor="up-name" error={error}>
            <input
              id="up-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Hydraulic Manifold Program"
              className={cls.input}
            />
          </Field>
          <Field label="Description" htmlFor="up-desc" hint="Optional. One line on the drawings in this project.">
            <textarea
              id="up-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={cls.textarea}
            />
          </Field>
        </form>
      </Modal>

      <ConfirmModal
        open={toDelete !== null}
        tone="danger"
        title={`Delete "${toDelete?.name ?? ''}"?`}
        description="This removes the project and its checklists. Completed QC runs keep their historical records."
        confirmLabel="Delete project"
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteProject(toDelete.id);
          setToDelete(null);
        }}
      />
    </div>
  );
};

interface ProjectGroupProps {
  title: string;
  description: string;
  items: Project[];
  countChecklists: (id: string) => number;
  countRuns: (id: string) => number;
  onEdit?: (p: Project) => void;
  onDelete?: (p: Project) => void;
  emptyAction?: React.ReactNode;
}

const ProjectGroup: React.FC<ProjectGroupProps> = ({
  title,
  description,
  items,
  countChecklists,
  countRuns,
  onEdit,
  onDelete,
  emptyAction,
}) => (
  <section>
    <div className="mb-3">
      <h2 className="text-[14px] font-semibold text-ink">{title}</h2>
      <p className="text-[12px] text-ink-3">{description}</p>
    </div>
    {items.length === 0 ? (
      <div className={cls.card}>
        <EmptyState title="No projects here yet" action={emptyAction} />
      </div>
    ) : (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((p) => (
          <article key={p.id} className={`${cls.card} flex flex-col transition hover:border-line-strong`}>
            <div className="flex-1 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent">
                    <FolderKanban className="h-4 w-4" />
                  </div>
                  <h3 className="truncate text-[14px] font-semibold text-ink">{p.name}</h3>
                </div>
                <StatusPill value={p.scope} />
              </div>
              <p className="mt-2.5 line-clamp-2 text-[12px] leading-5 text-ink-3">{p.description}</p>
              <dl className="mt-4 flex gap-6 text-[12px]">
                <div>
                  <dt className="text-ink-4">Checklists</dt>
                  <dd className="font-mono font-medium text-ink">{countChecklists(p.id)}</dd>
                </div>
                <div>
                  <dt className="text-ink-4">My runs</dt>
                  <dd className="font-mono font-medium text-ink">{countRuns(p.id)}</dd>
                </div>
                <div>
                  <dt className="text-ink-4">Updated</dt>
                  <dd className="font-medium text-ink">{formatDate(p.updatedAt)}</dd>
                </div>
              </dl>
            </div>
            <div className="flex items-center justify-between border-t border-line px-5 py-3">
              <Link
                to={`/app/projects/${p.id}`}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-accent hover:underline"
              >
                Open project <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <div className="flex items-center gap-3">
                {onEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(p)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-3 hover:text-ink"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(p)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-3 hover:text-fail"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    )}
  </section>
);
