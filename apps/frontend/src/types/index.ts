export type Role = 'SUPER_ADMIN' | 'USER';

export type UserStatus =
  | 'PENDING_EMAIL'
  | 'PENDING_APPROVAL'
  | 'ACTIVE'
  | 'REJECTED'
  | 'SUSPENDED';

export type DomainStatus = 'ALLOWED' | 'BLOCKED';
export type RunMode = 'LIMITED' | 'UNLIMITED';
export type ChecklistScope = 'STANDARD' | 'DOMAIN';
export type ChecklistStatus = 'DRAFT' | 'PUBLISHED';
export type QcRunStatus = 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
export type ItemResultStatus = 'PASS' | 'FAIL' | 'FLAGGED';

export interface DomainSetting {
  id: string;
  domain: string; // '*' for Standard Configuration
  status: DomainStatus | null;
  checklistCreationEnabled: boolean | null;
  runMode: RunMode | null;
  dailyLimit: number | null;
  weeklyLimit: number | null;
  monthlyLimit: number | null;
  maxFilesPerRun: number | null;
  maxFileSizeMb: number | null;
  maxUsers: number | null;
  maxProjects: number | null;
  maxChecklistsPerProject: number | null;
  maxItemsPerChecklist: number | null;
  createdFrom: 'SYSTEM' | 'ADMIN' | 'SIGNUP';
  isNew?: boolean;
  notes?: string;
  userCount: number;
  runsThisMonth: number;
  lastActivityAt: string;
}

export interface EffectiveDomainPolicy {
  domain: string;
  blocked: boolean;
  canCreateChecklist: boolean;
  unlimitedRuns: boolean;
  dailyLimit: number;
  weeklyLimit: number;
  monthlyLimit: number;
  maxFilesPerRun: number;
  maxFileSizeMb: number;
  maxUsers: number;
  maxProjects: number;
  maxChecklistsPerProject: number;
  maxItemsPerChecklist: number;
}

export interface EmailException {
  id: string;
  email: string;
  reason: string;
  createdBy: string;
  createdAt: string;
}

export interface UserPermissionsOverride {
  customDailyLimit?: number | null;
  customWeeklyLimit?: number | null;
  customMonthlyLimit?: number | null;
  customMaxFiles?: number | null;
  canCreateChecklistOverride?: boolean | null;
}

export interface User {
  id: string;
  email: string;
  domain: string;
  fullName: string;
  companyName: string;
  designation?: string;
  phone?: string;
  role: Role;
  status: UserStatus;
  emailVerifiedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  failedLogins: number;
  lockedUntil?: string;
  lastLoginAt?: string;
  createdAt: string;
  runCount: number;
  usage: {
    dailyUsed: number;
    weeklyUsed: number;
    monthlyUsed: number;
  };
  overrides?: UserPermissionsOverride;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  scope: ChecklistScope;
  domain?: string; // present when scope === 'DOMAIN'
  createdBy: string;
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  section: string;
  title: string;
  severity: string;
  expected: string;
  cadFetchers: string[];
  description: string;
  sortOrder: number;
}

export interface Checklist {
  id: string;
  projectId: string;
  name: string;
  description: string;
  scope: ChecklistScope;
  domain?: string; // present when scope === 'DOMAIN'
  createdBy: string;
  createdByEmail: string;
  version: number;
  status: ChecklistStatus;
  items: ChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

export interface SamplePdfFile {
  id: string;
  projectId: string;
  checklistId: string;
  fileName: string;
  category: string;
  sizeMb: number;
  pages: number;
  uploadedBy: string;
  uploadedAt: string;
  description: string;
}

export interface QcRunFile {
  id: string;
  fileName: string;
  sizeMb: number;
  mimeType: 'application/pdf';
  scanStatus: 'CLEAN' | 'SCANNING';
}

export interface QcRunItemResult {
  itemId: string;
  section: string;
  title: string;
  result: ItemResultStatus;
  confidence: number;
  remarks: string;
}

export interface QcRun {
  id: string;
  projectId: string;
  userId: string;
  userEmail: string;
  userName: string;
  domain: string;
  checklistId: string;
  checklistName: string;
  checklistVersion: number;
  status: QcRunStatus;
  countsTowardQuota: boolean;
  files: QcRunFile[];
  itemResults: QcRunItemResult[];
  summary: {
    total: number;
    passed: number;
    failed: number;
    flagged: number;
  };
  error?: string;
  createdAt: string;
  completedAt?: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail: string;
  actorRole: Role;
  action: string;
  entity: string;
  entityId: string;
  oldValue?: string;
  newValue?: string;
  ip: string;
  createdAt: string;
}

export type ErrorSeverity = 'CRITICAL' | 'ERROR' | 'WARNING';
export type ErrorSource = 'QC_ENGINE' | 'AUTH' | 'UPLOAD' | 'API' | 'SYSTEM';

export interface ErrorLog {
  id: string;
  code: string;
  severity: ErrorSeverity;
  source: ErrorSource;
  message: string;
  details: string;
  actorEmail?: string;
  domain?: string;
  entityId?: string;
  endpoint?: string;
  ip: string;
  createdAt: string;
}

export interface PlatformSettings {
  confidenceThreshold: number;
  jobTimeoutMinutes: number;
  verificationLinkHours: number;
  otpExpiryMinutes: number;
  maxFailedLogins: number;
  lockoutMinutes: number;
  timezone: string;
  reportRetentionDays: number;
}

export interface SimulatedEmail {
  id: string;
  to: string;
  subject: string;
  body: string;
  actionLabel?: string;
  actionUrl?: string;
  sentAt: string;
  read?: boolean;
}

export interface ApiEndpointDoc {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  summary: string;
  auth: 'Public' | 'Bearer (USER/ADMIN)' | 'Bearer (SUPER_ADMIN)';
  requestFields?: string[];
  responseFields?: string[];
  errorCodes?: string[];
}
