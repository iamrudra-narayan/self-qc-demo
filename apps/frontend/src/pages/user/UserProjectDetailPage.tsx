import React, { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Pencil, PlayCircle, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusPill } from '../../components/ui/StatusPill';
import { Tabs } from '../../components/ui/Tabs';
import { SlideOver } from '../../components/ui/SlideOver';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { CheckItemCard, ChecklistBuilderModal, ChecklistMetaModal } from '../../components/ChecklistBuilderModal';
import { RunQcPage } from './RunQcPage';
import { UserHistoryPage } from './UserHistoryPage';
import { cls } from '../../components/ui/styles';
import { formatDate } from '../../lib/format';
import type { Checklist } from '../../types';

type ProjectTab = 'checklists' | 'run' | 'history';

export const UserProjectDetailPage: React.FC = () => {
  const { projectId } = useParams();
  const [params, setParams] = useSearchParams();
  const { projects, checklists, qcRuns, currentUser, getEffectivePolicy, deleteChecklist } = useApp();

  const initialTab = params.get('tab');
  const [tab, setTab] = useState<ProjectTab>(
    initialTab === 'run' || initialTab === 'history' ? initialTab : 'checklists'
  );
  const [viewing, setViewing] = useState<Checklist | null>(null);
  const [checklistMeta, setChecklistMeta] = useState<Checklist | 'new' | null>(null);
  const [checklistItems, setChecklistItems] = useState<Checklist | null>(null);
  const [toDelete, setToDelete] = useState<Checklist | null>(null);

  const policy = getEffectivePolicy(currentUser.domain, currentUser.overrides);
  const canCreate = policy.canCreateChecklist && !policy.blocked;
  const checklistCountForCap = checklists.filter((c) => c.projectId === projectId).length;
  const atChecklistCap =
    policy.maxChecklistsPerProject !== -1 && checklistCountForCap >= policy.maxChecklistsPerProject;

  const project = projects.find(
    (p) => p.id === projectId && (p.scope === 'STANDARD' || (p.scope === 'DOMAIN' && p.domain === currentUser.domain))
  );

  if (!project) {
    return (
      <section className={cls.card}>
        <EmptyState
          title="Project not found"
          description="It may have been removed, or it belongs to another domain."
          action={
            <Link to="/app/projects" className={cls.btnSecondary}>
              <ArrowLeft className="h-4 w-4" /> Back to projects
            </Link>
          }
        />
      </section>
    );
  }

  const canManageProjectChecklists = canCreate && project.scope === 'DOMAIN' && project.domain === currentUser.domain;
  const canCreateChecklist = canManageProjectChecklists && !atChecklistCap;

  const projectChecklists = checklists.filter(
    (c) =>
      c.projectId === project.id &&
      (project.scope === 'STANDARD' ? c.status === 'PUBLISHED' : true)
  );
  const projectRunsCount = qcRuns.filter((r) => r.projectId === project.id && r.userId === currentUser.id).length;

  const switchTab = (next: ProjectTab) => {
    setTab(next);
    setParams(next === 'checklists' ? {} : { tab: next }, { replace: true });
  };

  return (
    <div>
      <div className="pb-5">
        <Link to="/app/projects" className="mb-2.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-3 hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> Projects
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[22px] font-semibold tracking-tight text-ink">{project.name}</h1>
              <StatusPill value={project.scope} />
            </div>
            <p className="mt-1 text-[13px] text-ink-3">{project.description}</p>
          </div>
          {tab === 'checklists' && (
            <div className="flex items-center gap-2">
              {canManageProjectChecklists && (
                <button
                  type="button"
                  className={cls.btnSecondary}
                  disabled={atChecklistCap}
                  title={
                    atChecklistCap
                      ? `Checklist limit reached (${policy.maxChecklistsPerProject} max per project)`
                      : undefined
                  }
                  onClick={() => setChecklistMeta('new')}
                >
                  <Plus className="h-4 w-4" /> New checklist
                </button>
              )}
              <button
                type="button"
                className={cls.btnPrimary}
                disabled={projectChecklists.length === 0}
                onClick={() => switchTab('run')}
              >
                <PlayCircle className="h-4 w-4" /> Start QC run
              </button>
            </div>
          )}
        </div>
      </div>

      <Tabs
        label="Project workspace"
        value={tab}
        onChange={switchTab}
        items={[
          { key: 'checklists', label: 'Checklists', count: projectChecklists.length },
          { key: 'run', label: 'QC Run' },
          { key: 'history', label: 'History', count: projectRunsCount },
        ]}
      />

      <div className="mt-6">
        {tab === 'checklists' && (
          <>
            {projectChecklists.length === 0 ? (
              <div className={cls.card}>
                <EmptyState
                  title="No checklists in this project yet"
                  description="Create a checklist first, then add check items with Manage checks."
                  action={
                    canCreateChecklist ? (
                      <button type="button" className={cls.btnPrimary} onClick={() => setChecklistMeta('new')}>
                        <Plus className="h-4 w-4" /> New checklist
                      </button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {projectChecklists.map((c) => (
                    <article key={c.id} className={`${cls.card} flex flex-col`}>
                      <div className="flex-1 p-5">
                        <h3 className="text-[14px] font-semibold text-ink">{c.name}</h3>
                        <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-ink-3">{c.description}</p>
                        <dl className="mt-4 flex gap-5 text-[12px]">
                          <div>
                            <dt className="text-ink-4">Checks</dt>
                            <dd className="font-mono font-medium text-ink">{c.items.length}</dd>
                          </div>
                          <div>
                            <dt className="text-ink-4">Version</dt>
                            <dd className="font-mono font-medium text-ink">v{c.version}</dd>
                          </div>
                          <div>
                            <dt className="text-ink-4">Updated</dt>
                            <dd className="font-medium text-ink">{formatDate(c.updatedAt)}</dd>
                          </div>
                        </dl>
                      </div>
                      <div className="flex items-center justify-between border-t border-line px-5 py-3">
                        <button type="button" onClick={() => setViewing(c)} className="text-[13px] font-medium text-accent hover:underline">
                          View checks
                        </button>
                        <div className="flex items-center gap-3">
                          {canManageProjectChecklists && (
                            <>
                              <button
                                type="button"
                                onClick={() => setChecklistMeta(c)}
                                className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-3 hover:text-ink"
                              >
                                <Pencil className="h-3.5 w-3.5" /> Details
                              </button>
                              <button
                                type="button"
                                onClick={() => setChecklistItems(c)}
                                className="text-[12px] font-medium text-accent hover:underline"
                              >
                                Manage checks
                              </button>
                              <button
                                type="button"
                                onClick={() => setToDelete(c)}
                                className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-3 hover:text-fail"
                              >
                                <Trash2 className="h-3.5 w-3.5" /> Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
              </div>
            )}
          </>
        )}

        {tab === 'run' && <RunQcPage projectId={project.id} embedded />}

        {tab === 'history' && (
          <UserHistoryPage projectId={project.id} embedded onStartNewRun={() => switchTab('run')} />
        )}
      </div>

      <SlideOver
        open={!!viewing}
        onClose={() => setViewing(null)}
        width="lg"
        title={viewing?.name ?? ''}
        description={viewing ? `${project.name} · v${viewing.version}` : undefined}
      >
        {viewing && (
          <div className="space-y-4">
            <p className="text-[13px] leading-6 text-ink-2">{viewing.description}</p>
            <div className="space-y-3">
              {[...viewing.items]
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((item) => (
                  <CheckItemCard key={item.id} item={item} />
                ))}
            </div>
          </div>
        )}
      </SlideOver>

      <ChecklistMetaModal
        open={checklistMeta !== null}
        onClose={() => setChecklistMeta(null)}
        initial={checklistMeta === 'new' ? null : checklistMeta}
        projectId={project.id}
        projectName={project.name}
        mode="USER"
        onManageChecks={(created) => setChecklistItems(created)}
      />
      {checklistItems && (
        <ChecklistBuilderModal
          open
          onClose={() => setChecklistItems(null)}
          checklist={checklists.find((c) => c.id === checklistItems.id) ?? checklistItems}
          projectName={project.name}
          mode="USER"
        />
      )}

      <ConfirmModal
        open={toDelete !== null}
        tone="danger"
        title={`Delete "${toDelete?.name ?? ''}"?`}
        description="Completed runs keep their snapshot of the checks they ran."
        confirmLabel="Delete checklist"
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteChecklist(toDelete.id);
          setToDelete(null);
        }}
      />
    </div>
  );
};
