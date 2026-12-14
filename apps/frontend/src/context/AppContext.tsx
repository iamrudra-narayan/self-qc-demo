import React, { createContext, useContext, useState } from 'react';
import {
  AuditLog,
  Checklist,
  DomainSetting,
  EffectiveDomainPolicy,
  EmailException,
  ErrorLog,
  ErrorSeverity,
  ErrorSource,
  PlatformSettings,
  Project,
  QcRun,
  QcRunFile,
  QcRunItemResult,
  Role,
  SamplePdfFile,
  SimulatedEmail,
  User,
  UserPermissionsOverride,
  UserStatus,
} from '../types';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_CHECKLISTS,
  INITIAL_DOMAINS,
  INITIAL_ERROR_LOGS,
  INITIAL_EXCEPTIONS,
  INITIAL_PLATFORM_SETTINGS,
  INITIAL_PROJECTS,
  INITIAL_QC_RUNS,
  INITIAL_SAMPLE_PDFS,
  INITIAL_USERS,
} from '../data/mockData';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}

interface AppContextValue {
  // Current session
  currentUser: User;
  setCurrentUserById: (userId: string) => void;
  isAuthenticated: boolean;
  signOut: () => void;

  // Data
  domains: DomainSetting[];
  exceptions: EmailException[];
  users: User[];
  projects: Project[];
  checklists: Checklist[];
  samplePdfs: SamplePdfFile[];
  qcRuns: QcRun[];
  auditLogs: AuditLog[];
  errorLogs: ErrorLog[];
  platformSettings: PlatformSettings;
  emails: SimulatedEmail[];
  pushSimulatedEmail: (email: Omit<SimulatedEmail, 'id' | 'sentAt'>) => void;
  markAllEmailsRead: () => void;

  // Helpers
  getEffectivePolicy: (domain: string, userOverrides?: UserPermissionsOverride) => EffectiveDomainPolicy;
  checkEmailDomainForSignup: (email: string) => {
    allowed: boolean;
    reason: string;
    domain: string;
    isException?: boolean;
    isNewDomain?: boolean;
  };
  addAuditLog: (action: string, entity: string, entityId: string, oldValue?: string, newValue?: string) => void;
  addErrorLog: (entry: {
    code: string;
    severity: ErrorSeverity;
    source: ErrorSource;
    message: string;
    details: string;
    entityId?: string;
    endpoint?: string;
  }) => void;

  // Actions
  registerUser: (data: { fullName: string; email: string; companyName: string }) => { user: User; token: string; tokenHash: string };
  verifyUserEmail: (email: string) => void;
  approveUser: (userId: string) => void;
  rejectUser: (userId: string, reason: string) => void;
  updateUserStatus: (userId: string, status: UserStatus) => void;
  updateUserRoleAndOverrides: (userId: string, role: Role, overrides: UserPermissionsOverride) => void;
  updateCurrentUserProfile: (patch: { fullName: string; companyName: string; designation?: string; phone?: string }) => void;

  saveDomain: (domainSetting: Omit<DomainSetting, 'id' | 'userCount' | 'runsThisMonth' | 'lastActivityAt'> & { id?: string }) => void;
  resetDomainToStandard: (domainId: string) => void;
  deleteDomain: (domainId: string) => void;
  addException: (email: string, reason: string) => void;
  deleteException: (id: string) => void;
  updatePlatformSettings: (settings: PlatformSettings) => void;

  saveProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Project | null;
  deleteProject: (id: string) => void;

  saveChecklist: (
    checklist: Omit<Checklist, 'id' | 'version' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Checklist | null;
  togglePublishChecklist: (id: string) => void;
  deleteChecklist: (id: string) => void;

  addSamplePdf: (pdf: Omit<SamplePdfFile, 'id' | 'uploadedAt' | 'uploadedBy'>) => void;
  deleteSamplePdf: (id: string) => void;

  createSimulatedQcRun: (params: {
    checklistId: string;
    selectedItemIds: string[];
    files: QcRunFile[];
    simulateFail?: boolean;
  }) => QcRun;
  cancelQcRun: (runId: string) => void;

  // Toasts
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], text: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [domains, setDomains] = useState<DomainSetting[]>(INITIAL_DOMAINS);
  const [exceptions, setExceptions] = useState<EmailException[]>(INITIAL_EXCEPTIONS);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [checklists, setChecklists] = useState<Checklist[]>(INITIAL_CHECKLISTS);
  const [samplePdfs, setSamplePdfs] = useState<SamplePdfFile[]>(INITIAL_SAMPLE_PDFS);
  const [qcRuns, setQcRuns] = useState<QcRun[]>(INITIAL_QC_RUNS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);
  const [errorLogs, setErrorLogs] = useState<ErrorLog[]>(INITIAL_ERROR_LOGS);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(INITIAL_PLATFORM_SETTINGS);
  const [emails, setEmails] = useState<SimulatedEmail[]>([
    {
      id: 'mail_seed_1',
      to: 'admin@technosoft.com',
      subject: '[Action Required] New Verified Signup: Priya Nair (mechcorp.com)',
      body: 'Priya Nair (priya.nair@mechcorp.com) verified their work email and is waiting for Super Admin approval.',
      actionLabel: 'Review Pending Approvals',
      actionUrl: '/admin/users',
      sentAt: '2026-12-10T08:30:00Z',
      read: false,
    },
  ]);
  const SESSION_KEY = 'qc_portal_session_user';
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushSimulatedEmail = (email: Omit<SimulatedEmail, 'id' | 'sentAt'>) => {
    setEmails((prev) => [
      { ...email, id: `mail_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, sentAt: new Date().toISOString(), read: false },
      ...prev,
    ]);
  };

  const markAllEmailsRead = () => {
    setEmails((prev) => prev.map((e) => ({ ...e, read: true })));
  };

  const isAuthenticated = currentUserId !== null && users.some((u) => u.id === currentUserId);
  const currentUser = users.find((u) => u.id === currentUserId) || users[0];

  const notify = (type: ToastMessage['type'], text: string) => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const addAuditLog = (
    action: string,
    entity: string,
    entityId: string,
    oldValue?: string,
    newValue?: string
  ) => {
    const entry: AuditLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      actorId: currentUser.id,
      actorEmail: currentUser.email,
      actorRole: currentUser.role,
      action,
      entity,
      entityId,
      oldValue,
      newValue,
      ip: '103.42.88.14',
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [entry, ...prev]);
  };

  const addErrorLog = (entry: {
    code: string;
    severity: ErrorSeverity;
    source: ErrorSource;
    message: string;
    details: string;
    entityId?: string;
    endpoint?: string;
  }) => {
    const record: ErrorLog = {
      id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      ...entry,
      actorEmail: currentUser.email,
      domain: currentUser.domain,
      ip: '103.42.88.14',
      createdAt: new Date().toISOString(),
    };
    setErrorLogs((prev) => [record, ...prev]);
  };

  const setCurrentUserById = (userId: string) => {
    try {
      localStorage.setItem(SESSION_KEY, userId);
    } catch {
      /* storage unavailable: session lives in memory only */
    }
    setCurrentUserId(userId);
  };

  const signOut = () => {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    setCurrentUserId(null);
  };

  const getEffectivePolicy = (
    domainName: string,
    userOverrides?: UserPermissionsOverride
  ): EffectiveDomainPolicy => {
    const std = domains.find((d) => d.domain === '*')!;
    const dom = domains.find((d) => d.domain.toLowerCase() === domainName.toLowerCase());

    const pick = <K extends keyof DomainSetting>(field: K) => {
      if (dom && dom[field] !== null && dom[field] !== undefined) {
        return dom[field];
      }
      return std[field];
    };

    const status = pick('status') as 'ALLOWED' | 'BLOCKED';
    const canCreateChecklist =
      userOverrides?.canCreateChecklistOverride !== undefined &&
      userOverrides?.canCreateChecklistOverride !== null
        ? userOverrides.canCreateChecklistOverride
        : Boolean(pick('checklistCreationEnabled'));

    const runMode = pick('runMode') as 'LIMITED' | 'UNLIMITED';

    return {
      domain: domainName,
      blocked: status === 'BLOCKED',
      canCreateChecklist,
      unlimitedRuns: runMode === 'UNLIMITED',
      dailyLimit: userOverrides?.customDailyLimit ?? Number(pick('dailyLimit') ?? 5),
      weeklyLimit: userOverrides?.customWeeklyLimit ?? Number(pick('weeklyLimit') ?? 30),
      monthlyLimit: userOverrides?.customMonthlyLimit ?? Number(pick('monthlyLimit') ?? 100),
      maxFilesPerRun: userOverrides?.customMaxFiles ?? Number(pick('maxFilesPerRun') ?? 5),
      maxFileSizeMb: Number(pick('maxFileSizeMb') ?? 25),
      maxUsers: Number(pick('maxUsers') ?? 10),
      maxProjects: Number(pick('maxProjects') ?? 10),
      maxChecklistsPerProject: Number(pick('maxChecklistsPerProject') ?? 10),
      maxItemsPerChecklist: Number(pick('maxItemsPerChecklist') ?? 50),
    };
  };

  const checkEmailDomainForSignup = (rawEmail: string) => {
    const email = rawEmail.trim().toLowerCase();
    const parts = email.split('@');
    if (parts.length !== 2 || !parts[1].includes('.')) {
      return { allowed: false, reason: 'Enter a valid work email address.', domain: '' };
    }
    const domain = parts[1];
    const exc = exceptions.find((e) => e.email.toLowerCase() === email);
    if (exc) {
      return {
        allowed: true,
        reason: `Allowed via Email Exception List (${exc.reason})`,
        domain,
        isException: true,
      };
    }
    const existingDom = domains.find((d) => d.domain.toLowerCase() === domain);
    if (existingDom) {
      if (existingDom.status === 'BLOCKED') {
        return {
          allowed: false,
          reason: `Domain "${domain}" is blocked. Please use a work email or contact Admin for an exception.`,
          domain,
        };
      }
      return {
        allowed: true,
        reason: `Recognized domain "${domain}" — inherits its configured policy.`,
        domain,
      };
    }
    return {
      allowed: true,
      reason: `New work domain "${domain}" — will be auto-added with Standard Configuration (*).`,
      domain,
      isNewDomain: true,
    };
  };

  const registerUser = (data: { fullName: string; email: string; companyName: string }) => {
    const email = data.email.trim().toLowerCase();
    const domain = email.split('@')[1];

    // Auto-create domain with Standard (*) defaults if new, or increment userCount if existing
    const existingDomain = domains.find((d) => d.domain.toLowerCase() === domain);
    if (!existingDomain) {
      const newDom: DomainSetting = {
        id: `dom_${Date.now()}`,
        domain,
        status: null,
        checklistCreationEnabled: null,
        runMode: null,
        dailyLimit: null,
        weeklyLimit: null,
        monthlyLimit: null,
        maxFilesPerRun: null,
        maxFileSizeMb: null,
        maxUsers: null,
        maxProjects: null,
        maxChecklistsPerProject: null,
        maxItemsPerChecklist: null,
        createdFrom: 'SIGNUP',
        isNew: true,
        notes: 'Auto-registered on user signup; inherits Standard Configuration (*).',
        userCount: 1,
        runsThisMonth: 0,
        lastActivityAt: new Date().toISOString(),
      };
      setDomains((prev) => [newDom, ...prev]);
      addAuditLog('DOMAIN_AUTO_CREATED', 'domain_settings', domain, undefined, 'Inherits Standard Configuration (*)');
    } else {
      setDomains((prev) =>
        prev.map((d) =>
          d.id === existingDomain.id
            ? { ...d, userCount: d.userCount + 1, lastActivityAt: new Date().toISOString() }
            : d
        )
      );
    }

    const newUser: User = {
      id: `u_${Date.now()}`,
      email,
      domain,
      fullName: data.fullName,
      companyName: data.companyName || domain,
      role: 'USER',
      status: 'PENDING_EMAIL',
      failedLogins: 0,
      createdAt: new Date().toISOString(),
      runCount: 0,
      usage: { dailyUsed: 0, weeklyUsed: 0, monthlyUsed: 0 },
    };
    const token = `vrf_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    const tokenHash = `sha256:${Array.from(token).reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0).toString(16).replace('-', '')}9f8a7c4b2e1d`;

    setUsers((prev) => [newUser, ...prev]);
    addAuditLog('USER_SIGNUP', 'users', email, undefined, `PENDING_EMAIL (hash:${tokenHash.slice(0, 18)}...)`);
    pushSimulatedEmail({
      to: email,
      subject: 'Verify your work email — CAD Drawings QC Self-Demo Portal',
      body: `Hi ${data.fullName}, please click the link below to verify your email. Valid for ${platformSettings.verificationLinkHours} hours. Only SHA-256 hash (${tokenHash.slice(0, 20)}...) is stored in auth_tokens.`,
      actionLabel: 'Verify Work Email',
      actionUrl: `/auth/verify-email?email=${encodeURIComponent(email)}&token=${token}`,
    });
    return { user: newUser, token, tokenHash };
  };

  const verifyUserEmail = (email: string) => {
    const now = new Date().toISOString();
    setUsers((prev) =>
      prev.map((u) =>
        u.email.toLowerCase() === email.toLowerCase()
          ? { ...u, status: 'ACTIVE', emailVerifiedAt: now, approvedAt: now, approvedBy: 'Email verification' }
          : u
      )
    );
    addAuditLog('EMAIL_VERIFIED', 'users', email, 'PENDING_EMAIL', 'ACTIVE');
    notify('success', 'Email verified! Your account is now active — you can sign in.');
  };

  const approveUser = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              status: 'ACTIVE',
              approvedBy: currentUser.email,
              approvedAt: new Date().toISOString(),
            }
          : u
      )
    );
    addAuditLog('USER_APPROVED', 'users', target.email, target.status, 'ACTIVE');
    pushSimulatedEmail({
      to: target.email,
      subject: 'Your CAD QC Self-Demo Account is Approved!',
      body: `Hi ${target.fullName}, Super Admin approved your account for domain ${target.domain}. You can now sign in and start running PDF QC checks.`,
      actionLabel: 'Sign In Now',
      actionUrl: '/auth/signin',
    });
    notify('success', `Approved ${target.fullName} (${target.email}). Approval email sent.`);
  };

  const rejectUser = (userId: string, reason: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, status: 'REJECTED', rejectionReason: reason } : u
      )
    );
    addAuditLog('USER_REJECTED', 'users', target.email, target.status, `REJECTED (${reason || 'No reason'})`);
    pushSimulatedEmail({
      to: target.email,
      subject: 'Update on your CAD QC Self-Demo Portal request',
      body: `Hi ${target.fullName}, your signup request was not approved.${reason ? ` Reason: ${reason}` : ''}`,
    });
    notify('warning', `Rejected ${target.email}. Notification email sent.`);
  };

  const updateUserStatus = (userId: string, status: UserStatus) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status } : u)));
    addAuditLog('USER_STATUS_CHANGED', 'users', target.email, target.status, status);
    if (status === 'SUSPENDED') {
      pushSimulatedEmail({
        to: target.email,
        subject: 'Your CAD QC Self-Demo Account has been Suspended',
        body: `Hi ${target.fullName}, your account access has been temporarily suspended by Super Admin.`,
      });
    }
    notify('info', `Updated ${target.email} status to ${status}.`);
  };

  const updateUserRoleAndOverrides = (
    userId: string,
    role: Role,
    overrides: UserPermissionsOverride
  ) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role, overrides } : u)));
    addAuditLog(
      'USER_PERMISSIONS_UPDATED',
      'users',
      target.email,
      `role:${target.role}`,
      `role:${role}, overrides:${JSON.stringify(overrides)}`
    );
    notify('success', `Saved role & custom quota overrides for ${target.email}.`);
  };

  const updateCurrentUserProfile = (patch: {
    fullName: string;
    companyName: string;
    designation?: string;
    phone?: string;
  }) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, ...patch } : u))
    );
    addAuditLog('PROFILE_UPDATED', 'users', currentUser.email, undefined, JSON.stringify(patch));
    notify('success', 'Profile updated successfully.');
  };

  const saveDomain = (
    domainSetting: Omit<DomainSetting, 'id' | 'userCount' | 'runsThisMonth' | 'lastActivityAt'> & {
      id?: string;
    }
  ) => {
    if (domainSetting.id) {
      setDomains((prev) =>
        prev.map((d) =>
          d.id === domainSetting.id
            ? { ...d, ...domainSetting, isNew: false, lastActivityAt: new Date().toISOString() }
            : d
        )
      );
      addAuditLog('DOMAIN_UPDATED', 'domain_settings', domainSetting.domain, undefined, `status:${domainSetting.status ?? 'STANDARD'}, mode:${domainSetting.runMode ?? 'STANDARD'}`);
      if (domainSetting.status === 'BLOCKED') {
        setUsers((prev) =>
          prev.map((u) =>
            u.domain.toLowerCase() === domainSetting.domain.toLowerCase() && u.role !== 'SUPER_ADMIN'
              ? { ...u, status: 'SUSPENDED' }
              : u
          )
        );
        notify('warning', `Domain "${domainSetting.domain}" blocked — existing users of this domain suspended.`);
      } else {
        notify('success', `Saved domain policy for "${domainSetting.domain}".`);
      }
    } else {
      const created: DomainSetting = {
        ...domainSetting,
        id: `dom_${Date.now()}`,
        userCount: 0,
        runsThisMonth: 0,
        lastActivityAt: new Date().toISOString(),
      };
      setDomains((prev) => [...prev, created]);
      addAuditLog('DOMAIN_CREATED', 'domain_settings', created.domain, undefined, `status:${created.status ?? 'STANDARD'}`);
      notify('success', `Added domain "${created.domain}".`);
    }
  };

  const resetDomainToStandard = (domainId: string) => {
    const dom = domains.find((d) => d.id === domainId);
    if (!dom || dom.domain === '*') return;
    setDomains((prev) =>
      prev.map((d) =>
        d.id === domainId
          ? {
              ...d,
              status: null,
              checklistCreationEnabled: null,
              runMode: null,
              dailyLimit: null,
              weeklyLimit: null,
              monthlyLimit: null,
              maxFilesPerRun: null,
              maxFileSizeMb: null,
              maxUsers: null,
              maxProjects: null,
              maxChecklistsPerProject: null,
              maxItemsPerChecklist: null,
              isNew: false,
            }
          : d
      )
    );
    addAuditLog('DOMAIN_RESET_TO_STANDARD', 'domain_settings', dom.domain, 'Custom overrides', 'Inherits Standard (*)');
    notify('info', `"${dom.domain}" reset to inherit Standard Configuration (*).`);
  };

  const deleteDomain = (domainId: string) => {
    const dom = domains.find((d) => d.id === domainId);
    if (!dom || dom.domain === '*') return;
    setDomains((prev) => prev.filter((d) => d.id !== domainId));
    addAuditLog('DOMAIN_DELETED', 'domain_settings', dom.domain);
    notify('warning', `Deleted domain "${dom.domain}".`);
  };

  const addException = (email: string, reason: string) => {
    const item: EmailException = {
      id: `exc_${Date.now()}`,
      email: email.trim().toLowerCase(),
      reason,
      createdBy: currentUser.email,
      createdAt: new Date().toISOString(),
    };
    setExceptions((prev) => [item, ...prev]);
    addAuditLog('EMAIL_EXCEPTION_ADDED', 'email_exceptions', item.email, undefined, reason);
    notify('success', `Added email exception for ${item.email}.`);
  };

  const deleteException = (id: string) => {
    const item = exceptions.find((e) => e.id === id);
    setExceptions((prev) => prev.filter((e) => e.id !== id));
    if (item) addAuditLog('EMAIL_EXCEPTION_REMOVED', 'email_exceptions', item.email);
    notify('info', 'Email exception removed.');
  };

  const updatePlatformSettings = (settings: PlatformSettings) => {
    setPlatformSettings(settings);
    addAuditLog('PLATFORM_SETTINGS_UPDATED', 'system_settings', 'global', undefined, `threshold:${settings.confidenceThreshold}%, lockout:${settings.maxFailedLogins}/${settings.lockoutMinutes}m`);
    notify('success', 'Platform-wide settings saved.');
  };

  const saveProject = (
    project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Project | null => {
    const now = new Date().toISOString();
    if (project.id) {
      let updated: Project | undefined;
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id === project.id) {
            updated = { ...p, ...project, updatedAt: now };
            return updated;
          }
          return p;
        })
      );
      // Keep child checklists synced with parent project's scope & domain
      setChecklists((prev) =>
        prev.map((c) =>
          c.projectId === project.id
            ? { ...c, scope: project.scope, domain: project.scope === 'DOMAIN' ? project.domain : undefined }
            : c
        )
      );
      addAuditLog('PROJECT_UPDATED', 'projects', project.name, undefined, `scope:${project.scope}`);
      notify('success', `Updated project "${project.name}".`);
      return updated ?? { ...project, id: project.id, createdAt: now, updatedAt: now };
    }

    if (project.scope === 'DOMAIN' && project.domain) {
      const policy = getEffectivePolicy(project.domain);
      if (policy.maxProjects !== -1) {
        const count = projects.filter(
          (p) => p.scope === 'DOMAIN' && p.domain?.toLowerCase() === project.domain!.toLowerCase()
        ).length;
        if (count >= policy.maxProjects) {
          notify(
            'error',
            `Project limit reached for ${project.domain} (${policy.maxProjects} max).`
          );
          return null;
        }
      }
    }

    const created: Project = {
      ...project,
      id: `proj_${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    setProjects((prev) => [created, ...prev]);
    addAuditLog('PROJECT_CREATED', 'projects', created.name, undefined, `scope:${created.scope}`);
    notify('success', `Created project "${created.name}".`);
    return created;
  };

  const deleteProject = (id: string) => {
    const target = projects.find((p) => p.id === id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setChecklists((prev) => prev.filter((c) => c.projectId !== id));
    setSamplePdfs((prev) => prev.filter((s) => s.projectId !== id));
    if (target) addAuditLog('PROJECT_DELETED', 'projects', target.name);
    notify('warning', 'Project and its checklists were deleted.');
  };

  const saveChecklist = (
    checklist: Omit<Checklist, 'id' | 'version' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Checklist | null => {
    if (checklist.scope === 'DOMAIN' && checklist.domain) {
      const policy = getEffectivePolicy(checklist.domain);
      if (policy.maxItemsPerChecklist !== -1 && checklist.items.length > policy.maxItemsPerChecklist) {
        notify(
          'error',
          `Item limit exceeded for ${checklist.domain} (${policy.maxItemsPerChecklist} max per checklist).`
        );
        return null;
      }
      if (!checklist.id && policy.maxChecklistsPerProject !== -1) {
        const count = checklists.filter((c) => c.projectId === checklist.projectId).length;
        if (count >= policy.maxChecklistsPerProject) {
          notify(
            'error',
            `Checklist limit reached for this project (${policy.maxChecklistsPerProject} max).`
          );
          return null;
        }
      }
    }

    if (checklist.id) {
      const updated: Checklist = {
        ...checklist,
        id: checklist.id,
        version: (checklists.find((c) => c.id === checklist.id)?.version ?? 0) + 1,
        createdAt: checklists.find((c) => c.id === checklist.id)?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setChecklists((prev) => prev.map((c) => (c.id === checklist.id ? { ...c, ...updated } : c)));
      addAuditLog('CHECKLIST_UPDATED', 'checklists', checklist.name, undefined, `items:${checklist.items.length}`);
      notify('success', `Updated checklist "${checklist.name}" (new version created).`);
      return updated;
    }

    const created: Checklist = {
      ...checklist,
      id: `cl_${Date.now()}`,
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setChecklists((prev) => [created, ...prev]);
    addAuditLog('CHECKLIST_CREATED', 'checklists', created.name, undefined, `scope:${created.scope}`);
    notify('success', `Created checklist "${created.name}".`);
    return created;
  };

  const togglePublishChecklist = (id: string) => {
    const target = checklists.find((c) => c.id === id);
    if (!target) return;
    const nextStatus = target.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    setChecklists((prev) => prev.map((c) => (c.id === id ? { ...c, status: nextStatus } : c)));
    addAuditLog('CHECKLIST_STATUS_CHANGED', 'checklists', target.name, target.status, nextStatus);
    notify('info', `Checklist "${target.name}" is now ${nextStatus}.`);
  };

  const deleteChecklist = (id: string) => {
    const target = checklists.find((c) => c.id === id);
    setChecklists((prev) => prev.filter((c) => c.id !== id));
    if (target) addAuditLog('CHECKLIST_DELETED', 'checklists', target.name);
    notify('warning', 'Checklist deleted.');
  };

  const addSamplePdf = (pdf: Omit<SamplePdfFile, 'id' | 'uploadedAt' | 'uploadedBy'>) => {
    const created: SamplePdfFile = {
      ...pdf,
      id: `pdf_${Date.now()}`,
      uploadedBy: currentUser.email,
      uploadedAt: new Date().toISOString(),
    };
    setSamplePdfs((prev) => [created, ...prev]);
    addAuditLog('SAMPLE_PDF_UPLOADED', 'sample_pdfs', created.fileName, undefined, `${created.sizeMb} MB`);
    notify('success', `Uploaded sample PDF "${created.fileName}".`);
  };

  const deleteSamplePdf = (id: string) => {
    const target = samplePdfs.find((p) => p.id === id);
    setSamplePdfs((prev) => prev.filter((p) => p.id !== id));
    if (target) addAuditLog('SAMPLE_PDF_DELETED', 'sample_pdfs', target.fileName);
    notify('info', 'Sample PDF removed.');
  };

  const createSimulatedQcRun = (params: {
    checklistId: string;
    selectedItemIds: string[];
    files: QcRunFile[];
    simulateFail?: boolean;
  }) => {
    const cl = checklists.find((c) => c.id === params.checklistId)!;
    const selectedItems = cl.items.filter((i) => params.selectedItemIds.includes(i.id));

    if (params.simulateFail) {
      const failedRun: QcRun = {
        id: `run_${Math.floor(800 + Math.random() * 199)}`,
        projectId: cl.projectId,
        userId: currentUser.id,
        userEmail: currentUser.email,
        userName: currentUser.fullName,
        domain: currentUser.domain,
        checklistId: cl.id,
        checklistName: cl.name,
        checklistVersion: cl.version,
        status: 'FAILED',
        countsTowardQuota: false,
        files: params.files,
        itemResults: [],
        summary: { total: selectedItems.length, passed: 0, failed: 0, flagged: 0 },
        error: 'QC Engine failed after 3 Celery retries — your run credit was automatically refunded (not counted).',
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
      };
      setQcRuns((prev) => [failedRun, ...prev]);
      addAuditLog('QC_RUN_FAILED_REFUNDED', 'qc_runs', failedRun.id, undefined, 'Credit refunded automatically');
      addErrorLog({
        code: 'QC_ENGINE_FAILED',
        severity: 'CRITICAL',
        source: 'QC_ENGINE',
        message: `QC Engine failed while processing ${params.files.map((f) => f.fileName).join(', ')}`,
        details: failedRun.error || 'QC Engine failed after 3 retries.',
        entityId: failedRun.id,
        endpoint: 'POST /api/v1/qc-runs',
      });
      return failedRun;
    }

    const itemResults: QcRunItemResult[] = selectedItems.map((item, idx) => {
      const confidence = idx % 4 === 2 ? 63 : idx % 3 === 1 ? 87 : 94;
      const result =
        confidence < platformSettings.confidenceThreshold
          ? 'FLAGGED'
          : idx % 5 === 3
          ? 'FAIL'
          : 'PASS';
      return {
        itemId: item.id,
        section: item.section,
        title: item.title,
        result,
        confidence,
        remarks:
          result === 'PASS'
            ? 'Verified automatically by CAD QC engine.'
            : result === 'FLAGGED'
            ? `Confidence ${confidence}% below threshold (${platformSettings.confidenceThreshold}%) — Needs manual review.`
            : 'Discrepancy detected in drawing callout vs standard.',
      };
    });

    const passed = itemResults.filter((r) => r.result === 'PASS').length;
    const failed = itemResults.filter((r) => r.result === 'FAIL').length;
    const flagged = itemResults.filter((r) => r.result === 'FLAGGED').length;

    const run: QcRun = {
      id: `run_${Math.floor(800 + Math.random() * 199)}`,
      projectId: cl.projectId,
      userId: currentUser.id,
      userEmail: currentUser.email,
      userName: currentUser.fullName,
      domain: currentUser.domain,
      checklistId: cl.id,
      checklistName: cl.name,
      checklistVersion: cl.version,
      status: 'COMPLETED',
      countsTowardQuota: true,
      files: params.files,
      itemResults,
      summary: { total: itemResults.length, passed, failed, flagged },
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    };

    setQcRuns((prev) => [run, ...prev]);
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              runCount: u.runCount + 1,
              usage: {
                dailyUsed: u.usage.dailyUsed + 1,
                weeklyUsed: u.usage.weeklyUsed + 1,
                monthlyUsed: u.usage.monthlyUsed + 1,
              },
            }
          : u
      )
    );
    addAuditLog(
      'QC_RUN_SUBMITTED',
      'qc_runs',
      run.id,
      undefined,
      `${params.files.length} PDF(s), ${selectedItems.length} item(s)`
    );
    return run;
  };

  const cancelQcRun = (runId: string) => {
    setQcRuns((prev) =>
      prev.map((r) => (r.id === runId ? { ...r, status: 'CANCELLED', countsTowardQuota: false } : r))
    );
    addAuditLog('QC_RUN_CANCELLED', 'qc_runs', runId, 'QUEUED', 'CANCELLED (credit refunded)');
    notify('info', `Run ${runId} cancelled and quota credit refunded.`);
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUserById,
        isAuthenticated,
        signOut,
        domains,
        exceptions,
        users,
        projects,
        checklists,
        samplePdfs,
        qcRuns,
        auditLogs,
        errorLogs,
        platformSettings,
        emails,
        pushSimulatedEmail,
        markAllEmailsRead,
        getEffectivePolicy,
        checkEmailDomainForSignup,
        addAuditLog,
        addErrorLog,
        registerUser,
        verifyUserEmail,
        approveUser,
        rejectUser,
        updateUserStatus,
        updateUserRoleAndOverrides,
        updateCurrentUserProfile,
        saveDomain,
        resetDomainToStandard,
        deleteDomain,
        addException,
        deleteException,
        updatePlatformSettings,
        saveProject,
        deleteProject,
        saveChecklist,
        togglePublishChecklist,
        deleteChecklist,
        addSamplePdf,
        deleteSamplePdf,
        createSimulatedQcRun,
        cancelQcRun,
        toasts,
        notify,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
