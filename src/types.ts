/* =========================================
   OJTea — Domain Types
   ========================================= */

export type Role = "student" | "supervisor";

export type Result<T = void> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

/* =========================================
   Authentication
   ========================================= */

export interface Session {
  role: Role | null;
  userId: string | null;
}

/* =========================================
   Users
   ========================================= */

export interface Intern {
  id: string;
  name: string;
  email: string;
  company: string;
  requiredHours: number;
  startDate: string;
}

export interface Supervisor {
  id: string;
  name: string;
  email: string;
  company: string;
}

/* =========================================
   Attendance
   ========================================= */

export type AttendanceStatus =
  | "pending"
  | "approved"
  | "rejected";

export interface AttendanceCorrection {
  reason: string;
  proposedTimeIn: string;
  proposedTimeOut: string;
  status: AttendanceStatus;
  rejectReason: string | null;
}

export interface Attendance {
  id: string;
  internId: string;
  date: string;
  timeIn: string;
  timeOut: string | null;
  hours: number;
  status: AttendanceStatus;
  rejectReason: string | null;
  correction: AttendanceCorrection | null;
}

/* =========================================
   Journals
   ========================================= */

export type JournalStatus =
  | "submitted"
  | "reviewed";

export interface Journal {
  id: string;
  internId: string;
  date: string;
  activities: string;
  lessons: string;
  status: JournalStatus;
  feedback: string | null;
}

/* =========================================
   Tasks
   ========================================= */

export type SubmissionMethod =
  | "file-link"
  | "repository"
  | "external";

export interface Task {
  id: string;
  title: string;
  instructions: string;
  dueDate: string;
  assignedTo: "all" | string[];
  method: SubmissionMethod;
  destinationUrl?: string;
  createdAt: string;
}

/* =========================================
   Task Submissions
   ========================================= */

export type SubmissionStatus =
  | "submitted"
  | "approved"
  | "returned";

export interface Submission {
  id: string;
  taskId: string;
  internId: string;
  url: string;
  title: string;
  note: string;
  status: SubmissionStatus;
  comment: string | null;
  version: number;
  submittedAt: string;
  returnedAt?: string;
}

/* =========================================
   Requirements
   ========================================= */

export interface RequirementDef {
  id: string;
  name: string;
  description: string;
}

export interface RequirementSubmission {
  id: string;
  requirementId: string;
  internId: string;
  url: string;
  note: string;
  status: SubmissionStatus;
  comment: string | null;
}

/* =========================================
   Performance Evaluation
   ========================================= */

export type CriterionId =
  | "quality"
  | "punctuality"
  | "initiative"
  | "communication"
  | "teamwork"
  | "professionalism";

export type Rating = 1 | 2 | 3 | 4 | 5;

export interface Evaluation {
  internId: string;
  ratings: Record<CriterionId, Rating>;
  comments: string;
  finalized: boolean;
  finalizedAt: string | null;
}

/* =========================================
   Internship Records
   ========================================= */

export type RecordStatus =
  | "requested"
  | "issued"
  | "declined";

export interface RecordRequest {
  id: string;
  internId: string;
  status: RecordStatus;
  declineReason: string | null;
  requestedAt: string;
  issuedAt: string | null;
}

/* =========================================
   Notifications
   ========================================= */

export interface Notification {
  id: string;
  recipientRole: Role;
  recipientId: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
}
