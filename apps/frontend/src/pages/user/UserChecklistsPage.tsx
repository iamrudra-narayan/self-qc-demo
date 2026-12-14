import React, { useState } from 'react';
import { Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { SlideOver } from '../../components/ui/SlideOver';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { CheckItemCard, ChecklistBuilderModal, ChecklistMetaModal } from '../../components/ChecklistBuilderModal';
import { cls } from '../../components/ui/styles';
import { formatDate } from '../../lib/format';
import type { Checklist } from '../../types';

export const UserChecklistsPage: React.FC = () => {
  const { projects, checklists, currentUser, getEffectivePolicy, deleteChecklist } = useApp();
  const policy = getEffectivePolicy(currentUser.domain, currentUser.overrides);
  const canCreate = policy.canCreateChecklist && !policy.blocked;

  const standard = checklists.filter((c) => c.scope === 'STANDARD' && c.status === 'PUBLISHED');
  const domainLists = checklists.filter((c) => c.scope === 'DOMAIN' && c.domain === currentUser.domain);

  const [viewing, setViewing] = useState<Checklist | null>(null);
  const [checklistMeta, setChecklistMeta] = useState<Checklist | 'new' | null>(null);
  const [checklistItems, setChecklistItems] = useState<Checklist | null>(null);
  const [toDelete, setToDelete] = useState<Checklist | null>(null);

  const defaultDomainProjectId =
    projects.find((p) => p.scope === 'DOMAIN' && p.domain === currentUser.domain)?.id ??
    projects[0]?.id ??
    '';

  return (
    <div>
      <PageHeader
        breadcrumb="Workspace"
        title="Checklists"
        description="Standard checklists are maintained by Technosoft. Domain checklists are shared with your organisation."
        actions={
          <button
            type="button"
            className={cls.btnPrimary}
            disabled={!canCreate}
            title={canCreate ? undefined : 'Checklist creation is turned off for your account'}
            onClick={() => setChecklistMeta('new')}
          >
            <Plus className="h-4 w-4" /> New checklist
          </button>
        }
      />

      {!canCreate && (
        <div className="mb-6 flex items-start gap-2.5 rounded-md border border-line bg-white px-4 py-3 text-[13px] text-ink-2">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" />
          <span>
            Checklist creation is turned off for {currentUser.domain}. You can still run and view all standard and domain checklists. Ask your
            Super Admin to enable it.
          </span>
        </div>
      )}

      <ChecklistGroup
        title="Standard checklists"
        description="Maintained by Technosoft. Available to every domain."
        lists={standard}
        onView={setViewing}
      />

      <div className="mt-8">
        <ChecklistGroup
          title="Domain checklists"
          description={`Shared within ${currentUser.domain}.`}
          lists={domainLists}
          onView={setViewing}
          onEditDetails={canCreate ? (c) => setChecklistMeta(c) : undefined}
          onManageChecks={canCreate ? (c) => setChecklistItems(c) : undefined}
          onDelete={setToDelete}
          emptyAction={
            canCreate ? (
              <button type="button" className={cls.btnPrimary} onClick={() => setChecklistMeta('new')}>
                Create the first one
              </button>
            ) : undefined
          }
        />
      </div>

      <SlideOver
        open={!!viewing}
        onClose={() => setViewing(null)}
        width="lg"
        title={viewing?.name ?? ''}
        description={viewing ? `${viewing.scope === 'STANDARD' ? 'Standard' : 'Domain'} checklist · v${viewing.version}` : undefined}
      >
        {viewing && <ChecklistDetail checklist={viewing} />}
      </SlideOver>

      <ChecklistMetaModal
        open={checklistMeta !== null}
        onClose={() => setChecklistMeta(null)}
        initial={checklistMeta === 'new' ? null : checklistMeta}
        projectId={
          (checklistMeta && checklistMeta !== 'new' ? checklistMeta.projectId : undefined) ??
          defaultDomainProjectId
        }
        mode="USER"
        onManageChecks={(created) => setChecklistItems(created)}
      />
      {checklistItems && (
        <ChecklistBuilderModal
          open
          onClose={() => setChecklistItems(null)}
          checklist={checklists.find((c) => c.id === checklistItems.id) ?? checklistItems}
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

interface ChecklistGroupProps {
  title: string;
  description: string;
  lists: Checklist[];
  onView: (c: Checklist) => void;
  onEditDetails?: (c: Checklist) => void;
  onManageChecks?: (c: Checklist) => void;
  onDelete?: (c: Checklist) => void;
  emptyAction?: React.ReactNode;
}

const ChecklistGroup: React.FC<ChecklistGroupProps> = ({
  title,
  description,
  lists,
  onView,
  onEditDetails,
  onManageChecks,
  onDelete,
  emptyAction,
}) => (
  <section>
    <div className="mb-3">
      <h2 className="text-[14px] font-semibold text-ink">{title}</h2>
      <p className="text-[12px] text-ink-3">{description}</p>
    </div>
    {lists.length === 0 ? (
      <div className={cls.card}>
        <EmptyState title="No checklists here yet" action={emptyAction} />
      </div>
    ) : (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {lists.map((c) => (
          <article key={c.id} className={`${cls.card} flex flex-col`}>
            <div className="flex-1 p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[14px] font-semibold text-ink">{c.name}</h3>
                <StatusPill value={c.scope} />
              </div>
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
              <button type="button" onClick={() => onView(c)} className="text-[13px] font-medium text-accent hover:underline">
                View checks
              </button>
              <div className="flex items-center gap-3">
                {onEditDetails && (
                  <button
                    type="button"
                    onClick={() => onEditDetails(c)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-3 hover:text-ink"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Details
                  </button>
                )}
                {onManageChecks && (
                  <button
                    type="button"
                    onClick={() => onManageChecks(c)}
                    className="text-[12px] font-medium text-accent hover:underline"
                  >
                    Manage checks
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(c)}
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

const ChecklistDetail: React.FC<{ checklist: Checklist }> = ({ checklist }) => (
  <div className="space-y-4">
    <p className="text-[13px] leading-6 text-ink-2">{checklist.description}</p>
    <dl className="grid grid-cols-2 gap-4 rounded-md border border-line bg-canvas/50 p-4 text-[12px]">
      <div>
        <dt className="text-ink-3">Created by</dt>
        <dd className="mt-0.5 font-medium text-ink">{checklist.createdByEmail}</dd>
      </div>
      <div>
        <dt className="text-ink-3">Last updated</dt>
        <dd className="mt-0.5 font-medium text-ink">{formatDate(checklist.updatedAt)}</dd>
      </div>
    </dl>
    <div className="space-y-3">
      {[...checklist.items]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((item) => (
          <CheckItemCard key={item.id} item={item} />
        ))}
    </div>
  </div>
);
