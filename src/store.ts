import { create } from 'zustand';
import type { Attendance, Evaluation, Intern, Journal, Notification, Rating, RecordRequest, RequirementSubmission, Result, Role, Session, Submission, Task } from './types';
import { createDemoSupervisors, createSeed, DEMO_COMPANY } from './seed';
import type { DemoData } from './seed';
import { getLatestSubmission, isTaskAssigned } from './lib/hours';
import { getEligibility } from './lib/eligibility';
import { localDate, localTime } from './lib/format';
import { calculateHours, firstError, validateAttendanceInterval, validateDate, validateIntern, validateSubmission, validateUrl } from './lib/validate';

type InternInput = Omit<Intern, 'id'>;
type JournalInput = Pick<Journal, 'internId' | 'date' | 'activities' | 'lessons'> & { id?: string };
type TaskInput = Omit<Task, 'id' | 'createdAt'>;
type SubmissionInput = Pick<Submission, 'url' | 'title' | 'note'>;
type RequirementInput = Pick<RequirementSubmission, 'url' | 'note'>;
type EvaluationInput = Pick<Evaluation, 'ratings' | 'comments'>;
type CorrectionInput = { proposedTimeIn: string; proposedTimeOut: string; reason: string };

export interface StoreActions {
  signIn(role: Role, email: string): Promise<Result>;
  signOut(): Promise<Result>;
  addIntern(data: InternInput): Promise<Result<Intern>>;
  updateIntern(id: string, data: InternInput): Promise<Result<Intern>>;
  timeIn(internId: string): Promise<Result<Attendance>>;
  timeOut(internId: string): Promise<Result<Attendance>>;
  requestCorrection(attendanceId: string, data: CorrectionInput): Promise<Result>;
  reviewAttendance(id: string, decision: 'approve' | 'reject', reason?: string): Promise<Result>;
  reviewCorrection(attendanceId: string, decision: 'approve' | 'reject', reason?: string): Promise<Result>;
  saveJournal(data: JournalInput): Promise<Result<Journal>>;
  reviewJournal(id: string, feedback: string): Promise<Result>;
  createTask(data: TaskInput): Promise<Result<Task>>;
  submitTask(taskId: string, internId: string, data: SubmissionInput): Promise<Result<Submission>>;
  reviewSubmission(id: string, decision: 'approve' | 'return', comment?: string): Promise<Result>;
  submitRequirement(requirementId: string, internId: string, data: RequirementInput): Promise<Result<RequirementSubmission>>;
  reviewRequirement(id: string, decision: 'approve' | 'return', comment?: string): Promise<Result>;
  saveEvaluation(internId: string, data: EvaluationInput, finalize: boolean): Promise<Result>;
  requestRecord(internId: string): Promise<Result<RecordRequest>>;
  reviewRecord(id: string, decision: 'issue' | 'decline', reason?: string): Promise<Result>;
  markNotificationRead(id: string): Promise<Result>;
  markAllNotificationsRead(): Promise<Result>;
}

export type OJTeaStore = DemoData & StoreActions;
const ok = <T = void>(data?: T): Result<T> => ({ ok: true, data });
const fail = <T = void>(error: string): Result<T> => ({ ok: false, error });
const id = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const timestamp = () => new Date().toISOString();
const notify = (recipientRole: Role, recipientId: string, message: string, link: string): Notification => ({ id: id(), recipientRole, recipientId, message, link, read: false, createdAt: timestamp() });
const studentNotice = (internId: string, message: string, link: string) => notify('student', internId, message, link);
const supervisorNotice = (message: string, link: string) => notify('supervisor', 'all-supervisors', message, link);
const nameOf = (state: DemoData, internId: string) => state.interns.find(i => i.id === internId)?.name ?? 'The intern';
const canSupervise = (state: DemoData) => state.session.role === 'supervisor' && state.supervisors.some(s => s.id === state.session.userId);
const canActAsIntern = (state: DemoData, internId: string) => state.session.role === 'student' && state.session.userId === internId && state.interns.some(i => i.id === internId);
const ownsNotification = (state: DemoData, n: Notification) => state.session.role === n.recipientRole && (state.session.userId === n.recipientId || (state.session.role === 'supervisor' && n.recipientId === 'all-supervisors'));
const denied = 'This action is not available for your account.';

// The existing key and version are retained so previous demo data is not lost.
const DATA_KEY = 'ojtea-demo-store';
const SESSION_KEY = 'ojtea-tab-session';
const WRITE_LOCK = 'ojtea-demo-store-write';
type SharedData = Omit<DemoData, 'session'>;
const signedOut: Session = { role: null, userId: null };
const sharedFields = ['interns', 'supervisors', 'attendance', 'journals', 'tasks', 'submissions', 'requirementDefs', 'requirementSubs', 'evaluations', 'recordRequests', 'notifications'] as const;

function sharedData(state: DemoData): SharedData {
  return {
    interns: state.interns, supervisors: state.supervisors, attendance: state.attendance,
    journals: state.journals, tasks: state.tasks, submissions: state.submissions,
    requirementDefs: state.requirementDefs, requirementSubs: state.requirementSubs,
    evaluations: state.evaluations, recordRequests: state.recordRequests,
    notifications: state.notifications,
  };
}

function decode(raw: string): { data: SharedData; legacy: boolean } {
  const envelope = JSON.parse(raw) as { state?: DemoData; version?: number };
  const state = envelope.state;
  if (envelope.version !== 1 || !state || !sharedFields.every(key => Array.isArray(state[key]))) {
    throw new Error('Invalid saved demo data.');
  }
  const data = sharedData(state);
  const supervisors = createDemoSupervisors();
  const accountsChanged = JSON.stringify(data.supervisors) !== JSON.stringify(supervisors);
  // Rename the former default company in existing browser data without resetting records.
  const companyChanged = data.interns.some(intern => intern.company === 'Harbor Tech Solutions');
  if (companyChanged) data.interns = data.interns.map(intern =>
    intern.company === 'Harbor Tech Solutions' ? { ...intern, company: DEMO_COMPANY } : intern,
  );
  const oldNotices = data.notifications.some(n => n.recipientRole === 'supervisor' && n.recipientId === 'carla');
  // The supervisor directory is fixed demo configuration. Upgrade saved accounts
  // without resetting any internship records or student accounts.
  if (accountsChanged) data.supervisors = supervisors;
  if (oldNotices) data.notifications = data.notifications.map(n =>
    n.recipientRole === 'supervisor' && n.recipientId === 'carla'
      ? { ...n, recipientId: 'all-supervisors' }
      : n,
  );
  return { data, legacy: accountsChanged || companyChanged || oldNotices || Object.prototype.hasOwnProperty.call(state, 'session') || Object.prototype.hasOwnProperty.call(state, 'simulateError') };
}

function validSession(session: Session, data: SharedData): Session {
  if (session.role === 'student' && data.interns.some(intern => intern.id === session.userId)) return session;
  if (session.role === 'supervisor' && data.supervisors.some(supervisor => supervisor.id === session.userId)) return session;
  return signedOut;
}

function readSession(data: SharedData): Session {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    return raw ? validSession(JSON.parse(raw) as Session, data) : signedOut;
  } catch { return signedOut; }
}

function writeSession(session: Session) {
  if (session.role === null) window.sessionStorage.removeItem(SESSION_KEY);
  else window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

let refreshFromStorage: (() => void) | undefined;

export const useOJTeaStore = create<OJTeaStore>()((update, get) => {
  let lastRaw: string | null = null;
  let legacy = false;
  let initial = sharedData(createSeed());
  try {
    const raw = window.localStorage.getItem(DATA_KEY);
    if (raw !== null) { const saved = decode(raw); initial = saved.data; legacy = saved.legacy; lastRaw = raw; }
  } catch { /* The next action reports inaccessible or invalid storage. */ }

  function writeShared(data: SharedData) {
    const raw = JSON.stringify({ state: data, version: 1 });
    window.localStorage.setItem(DATA_KEY, raw);
    lastRaw = raw;
    legacy = false;
  }

  // Read the current value, not the event payload: queued events may be stale.
  function refresh(initialize = false) {
    const raw = window.localStorage.getItem(DATA_KEY);
    if (raw === null) {
      if (lastRaw !== null) {
        const data = sharedData(createSeed());
        const session = validSession(get().session, data);
        if (session !== get().session) writeSession(session);
        lastRaw = null;
        legacy = false;
        update({ ...data, session });
      }
      if (initialize) writeShared(sharedData(get()));
      return;
    }
    if (raw !== lastRaw) {
      const saved = decode(raw);
      const data = saved.data;
      legacy = saved.legacy;
      const session = validSession(get().session, data);
      if (session !== get().session) writeSession(session);
      lastRaw = raw;
      update({ ...data, session });
    }
    // Migrate the old shared session away on the first action, under the write lock.
    if (initialize && legacy) writeShared(sharedData(get()));
  }

  refreshFromStorage = () => {
    try { refresh(); } catch { /* Do not overwrite good in-memory data on a failed read. */ }
  };

  // Actions use this commit helper. Session-only changes never write shared data.
  function set(patch: Partial<DemoData>) {
    const { session, ...changes } = patch;
    if (Object.keys(changes).length > 0) writeShared(sharedData({ ...get(), ...changes }));
    if (session !== undefined) writeSession(session);
    update(patch);
  }

  // Serialize read/validate/write across tabs on browsers with Web Locks support.
  // No timers or simulated network delay are introduced.
  const execute = async <T>(action: (state: OJTeaStore) => Result<T>): Promise<Result<T>> => {
    const run = () => {
      refresh(true);
      const state = get();
      return action(state);
    };
    try {
      if (typeof navigator !== 'undefined' && navigator.locks) {
        return await navigator.locks.request(WRITE_LOCK, run);
      }
      return run();
    } catch {
      return fail<T>('Unable to access or save your browser data. Check browser storage permissions and try again.');
    }
  };

  return {
    ...initial,
    session: readSession(initial),
    signIn: (role, email) => execute(state => {
      const accounts = role === 'student' ? state.interns : state.supervisors;
      const account = accounts.find(a => a.email.toLowerCase() === email.trim().toLowerCase());
      if (!account) return fail('This email isn’t registered. Choose an account below.');
      set({ session: { role, userId: account.id } });
      return ok();
    }),
    signOut: () => execute(() => { set({ session: { role: null, userId: null } }); return ok(); }),

    addIntern: data => execute(state => {
      if (!canSupervise(state)) return fail(denied);
      const error = firstError(validateIntern(data, state.interns));
      if (error) return fail(error);
      if (state.supervisors.some(s => s.email.toLowerCase() === data.email.trim().toLowerCase())) return fail('This email is already registered.');
      const intern: Intern = { ...data, id: id(), name: data.name.trim(), email: data.email.trim().toLowerCase(), company: data.company.trim() };
      set({ interns: [...state.interns, intern] });
      return ok(intern);
    }),
    updateIntern: (internId, data) => execute(state => {
      if (!canSupervise(state)) return fail(denied);
      if (!state.interns.some(i => i.id === internId)) return fail('Intern not found.');
      const error = firstError(validateIntern(data, state.interns, internId));
      if (error) return fail(error);
      if (state.supervisors.some(s => s.email.toLowerCase() === data.email.trim().toLowerCase())) return fail('This email is already registered.');
      const intern: Intern = { ...data, id: internId, name: data.name.trim(), email: data.email.trim().toLowerCase(), company: data.company.trim() };
      set({ interns: state.interns.map(i => i.id === internId ? intern : i) });
      return ok(intern);
    }),
    timeIn: internId => execute(state => {
      if (!canActAsIntern(state, internId)) return fail(denied);
      if (state.attendance.some(a => a.internId === internId && a.timeOut === null)) return fail('You already have an open attendance session. Time Out first.');
      const now = new Date();
      const date = localDate(now);
      const timeIn = localTime(now);
      const intern = state.interns.find(i => i.id === internId);
      if (intern && date < intern.startDate) return fail('Your internship has not started yet.');
      const error = validateAttendanceInterval(date, timeIn, null, state.attendance, internId);
      if (error) return fail(error);
      const attendance: Attendance = { id: id(), internId, date, timeIn, timeOut: null, hours: 0, status: 'pending', rejectReason: null, correction: null };
      set({ attendance: [...state.attendance, attendance] });
      return ok(attendance);
    }),
    timeOut: internId => execute(state => {
      if (!canActAsIntern(state, internId)) return fail(denied);
      const open = state.attendance.find(a => a.internId === internId && a.timeOut === null);
      if (!open) return fail('Time In before recording Time Out.');
      const now = new Date();
      const timeOut = localTime(now);
      // The model stores same-day intervals. A missed Time Out closes the open entry for correction.
      const missed = open.date !== localDate(now);
      const closedTime = missed ? '23:59:59' : timeOut;
      const error = validateAttendanceInterval(open.date, open.timeIn, closedTime, state.attendance, internId, open.id);
      if (error) return fail(error);
      const entry: Attendance = { ...open, timeOut: closedTime, hours: calculateHours(open.timeIn, closedTime), status: missed ? 'rejected' : 'pending', rejectReason: missed ? 'Time Out was missed. Request a correction with the actual times.' : null };
      set({ attendance: state.attendance.map(a => a.id === open.id ? entry : a), notifications: [...state.notifications, supervisorNotice(`${nameOf(state, internId)} ${missed ? 'closed a missed Time Out entry.' : 'submitted attendance for approval.'}`, '/supervisor/attendance')] });
      return ok(entry);
    }),
    requestCorrection: (attendanceId, data) => execute(state => {
      const entry = state.attendance.find(a => a.id === attendanceId);
      if (!entry) return fail('Attendance entry not found.');
      if (!canActAsIntern(state, entry.internId)) return fail(denied);
      if (entry.timeOut === null) return fail('Time Out before requesting a correction.');
      if (entry.correction?.status === 'pending') return fail('A correction request is already pending.');
      if (!data.reason.trim()) return fail('Enter a reason for the correction.');
      const error = validateAttendanceInterval(entry.date, data.proposedTimeIn, data.proposedTimeOut, state.attendance, entry.internId, entry.id);
      if (error) return fail(error);
      const updated: Attendance = { ...entry, correction: { ...data, reason: data.reason.trim(), status: 'pending', rejectReason: null } };
      set({ attendance: state.attendance.map(a => a.id === entry.id ? updated : a), notifications: [...state.notifications, supervisorNotice(`${nameOf(state, entry.internId)} requested an attendance correction.`, '/supervisor/attendance')] });
      return ok();
    }),
    reviewAttendance: (attendanceId, decision, reason) => execute(state => {
      if (!canSupervise(state)) return fail(denied);
      const entry = state.attendance.find(a => a.id === attendanceId);
      if (!entry || entry.status !== 'pending' || entry.timeOut === null) return fail('This attendance is not awaiting review.');
      if (entry.correction?.status === 'pending') return fail('Review the pending correction before reviewing this attendance.');
      if (decision === 'reject' && !reason?.trim()) return fail('Add a reason so the intern knows what to fix.');
      if (decision === 'approve') {
        const error = validateAttendanceInterval(entry.date, entry.timeIn, entry.timeOut, state.attendance, entry.internId, entry.id);
        if (error) return fail(error);
      }
      const updated: Attendance = { ...entry, status: decision === 'approve' ? 'approved' : 'rejected', rejectReason: decision === 'reject' ? reason!.trim() : null };
      set({ attendance: state.attendance.map(a => a.id === entry.id ? updated : a), notifications: [...state.notifications, studentNotice(entry.internId, `Your attendance for ${entry.date} was ${updated.status}.`, '/student/attendance')] });
      return ok();
    }),
    reviewCorrection: (attendanceId, decision, reason) => execute(state => {
      if (!canSupervise(state)) return fail(denied);
      const entry = state.attendance.find(a => a.id === attendanceId);
      const correction = entry?.correction;
      if (!entry || !correction || correction.status !== 'pending') return fail('No correction is awaiting review.');
      if (decision === 'reject' && !reason?.trim()) return fail('Add a reason so the intern knows what to fix.');
      if (decision === 'approve') {
        const error = validateAttendanceInterval(entry.date, correction.proposedTimeIn, correction.proposedTimeOut, state.attendance, entry.internId, entry.id);
        if (error) return fail(error);
      }
      const updated: Attendance = decision === 'approve' ? { ...entry, timeIn: correction.proposedTimeIn, timeOut: correction.proposedTimeOut, hours: calculateHours(correction.proposedTimeIn, correction.proposedTimeOut), status: 'approved', rejectReason: null, correction: { ...correction, status: 'approved', rejectReason: null } } : { ...entry, correction: { ...correction, status: 'rejected', rejectReason: reason!.trim() } };
      set({ attendance: state.attendance.map(a => a.id === entry.id ? updated : a), notifications: [...state.notifications, studentNotice(entry.internId, `Your attendance correction was ${decision === 'approve' ? 'approved' : 'rejected'}.`, '/student/attendance')] });
      return ok();
    }),
    saveJournal: data => execute(state => {
      if (!canActAsIntern(state, data.internId)) return fail(denied);
      const dateError = validateDate(data.date, 'past-or-today');
      if (dateError) return fail(dateError);
      if (!data.activities.trim() || !data.lessons.trim()) return fail('Enter activities and lessons learned.');
      const existing = data.id ? state.journals.find(j => j.id === data.id && j.internId === data.internId) : undefined;
      if (data.id && !existing) return fail('Journal not found.');
      if (existing?.status === 'reviewed') return fail('Reviewed journals cannot be edited.');
      if (state.journals.some(j => j.internId === data.internId && j.date === data.date && j.id !== data.id)) return fail('You already have a journal for this date.');
      const journal: Journal = { id: existing?.id ?? id(), internId: data.internId, date: data.date, activities: data.activities.trim(), lessons: data.lessons.trim(), status: 'submitted', feedback: null };
      set({ journals: existing ? state.journals.map(j => j.id === journal.id ? journal : j) : [...state.journals, journal], notifications: [...state.notifications, supervisorNotice(`${nameOf(state, data.internId)} ${existing ? 'updated' : 'submitted'} a journal.`, '/supervisor/journals')] });
      return ok(journal);
    }),
    reviewJournal: (journalId, feedback) => execute(state => {
      if (!canSupervise(state)) return fail(denied);
      const journal = state.journals.find(j => j.id === journalId);
      if (!journal || journal.status !== 'submitted') return fail('This journal is not awaiting review.');
      set({ journals: state.journals.map(j => j.id === journalId ? { ...j, status: 'reviewed', feedback: feedback.trim() || null } : j), notifications: [...state.notifications, studentNotice(journal.internId, 'Your journal was reviewed.', '/student/journals')] });
      return ok();
    }),
    createTask: data => execute(state => {
      if (!canSupervise(state)) return fail(denied);
      if (!data.title.trim() || !data.instructions.trim()) return fail('Enter a task title and instructions.');
      const error = validateDate(data.dueDate, 'today-or-future');
      if (error) return fail(error);
      if (data.destinationUrl && validateUrl(data.destinationUrl)) return fail(validateUrl(data.destinationUrl)!);
      const assigned = data.assignedTo === 'all' ? state.interns.map(i => i.id) : [...new Set(data.assignedTo)];
      if (!assigned.length || assigned.some(i => !state.interns.some(intern => intern.id === i))) return fail('Select at least one registered intern.');
      const task: Task = { ...data, assignedTo: data.assignedTo === 'all' ? 'all' : assigned, id: id(), title: data.title.trim(), instructions: data.instructions.trim(), createdAt: timestamp() };
      set({ tasks: [...state.tasks, task], notifications: [...state.notifications, ...assigned.map(i => studentNotice(i, `New task: ${task.title}.`, `/student/tasks/${task.id}`))] });
      return ok(task);
    }),
    submitTask: (taskId, internId, data) => execute(state => {
      if (!canActAsIntern(state, internId)) return fail(denied);
      const task = state.tasks.find(t => t.id === taskId);
      if (!task || !isTaskAssigned(task, internId)) return fail('This task is not assigned to you.');
      const error = firstError(validateSubmission(data));
      if (error) return fail(error);
      const previous = getLatestSubmission(state.submissions, taskId, internId);
      if (previous && previous.status !== 'returned') return fail('Only returned work can be resubmitted.');
      const submission: Submission = { ...data, title: data.title.trim(), note: data.note.trim(), id: id(), taskId, internId, status: 'submitted', comment: null, version: (previous?.version ?? 0) + 1, submittedAt: timestamp() };
      set({ submissions: [...state.submissions, submission], notifications: [...state.notifications, supervisorNotice(`${nameOf(state, internId)} ${previous ? 'resubmitted' : 'submitted'} ${task.title}.`, `/supervisor/tasks/${taskId}`)] });
      return ok(submission);
    }),
    reviewSubmission: (submissionId, decision, comment) => execute(state => {
      if (!canSupervise(state)) return fail(denied);
      const submission = state.submissions.find(s => s.id === submissionId);
      if (!submission || submission.status !== 'submitted' || getLatestSubmission(state.submissions, submission.taskId, submission.internId)?.id !== submission.id) return fail('This submission is not awaiting review.');
      if (decision === 'return' && !comment?.trim()) return fail('Add a comment so the intern knows what to revise.');
      const updated: Submission = { ...submission, status: decision === 'approve' ? 'approved' : 'returned', comment: comment?.trim() || null, returnedAt: decision === 'return' ? timestamp() : undefined };
      set({ submissions: state.submissions.map(s => s.id === submissionId ? updated : s), notifications: [...state.notifications, studentNotice(submission.internId, `Your task submission was ${updated.status === 'approved' ? 'approved' : 'returned for revision'}.`, `/student/tasks/${submission.taskId}`)] });
      return ok();
    }),
    submitRequirement: (requirementId, internId, data) => execute(state => {
      if (!canActAsIntern(state, internId)) return fail(denied);
      const definition = state.requirementDefs.find(d => d.id === requirementId);
      if (!definition) return fail('Requirement not found.');
      const error = validateUrl(data.url);
      if (error) return fail(error);
      if (data.note.length > 300) return fail('Keep your note to 300 characters or fewer.');
      const previous = state.requirementSubs.find(s => s.internId === internId && s.requirementId === requirementId);
      if (previous && previous.status !== 'returned') return fail('Only returned requirements can be resubmitted.');
      const submission: RequirementSubmission = { ...data, note: data.note.trim(), id: previous?.id ?? id(), requirementId, internId, status: 'submitted', comment: null };
      set({ requirementSubs: previous ? state.requirementSubs.map(s => s.id === previous.id ? submission : s) : [...state.requirementSubs, submission], notifications: [...state.notifications, supervisorNotice(`${nameOf(state, internId)} submitted ${definition.name}.`, '/supervisor/requirements')] });
      return ok(submission);
    }),
    reviewRequirement: (submissionId, decision, comment) => execute(state => {
      if (!canSupervise(state)) return fail(denied);
      const submission = state.requirementSubs.find(s => s.id === submissionId);
      if (!submission || submission.status !== 'submitted') return fail('This requirement is not awaiting review.');
      if (decision === 'return' && !comment?.trim()) return fail('Add a comment so the intern knows what to revise.');
      const updated: RequirementSubmission = { ...submission, status: decision === 'approve' ? 'approved' : 'returned', comment: comment?.trim() || null };
      set({ requirementSubs: state.requirementSubs.map(s => s.id === submissionId ? updated : s), notifications: [...state.notifications, studentNotice(submission.internId, `Your requirement was ${updated.status === 'approved' ? 'approved' : 'returned for revision'}.`, '/student/requirements')] });
      return ok();
    }),
    saveEvaluation: (internId, data, finalize) => execute(state => {
      if (!canSupervise(state)) return fail(denied);
      if (!state.interns.some(i => i.id === internId)) return fail('Intern not found.');
      const previous = state.evaluations.find(e => e.internId === internId);
      if (previous?.finalized) return fail('A finalized evaluation cannot be changed.');
      const keys = ['quality', 'punctuality', 'initiative', 'communication', 'teamwork', 'professionalism'] as const;
      const ratings: Rating[] = keys.map(k => data.ratings[k]);
      if (ratings.some(r => !Number.isInteger(r) || r < 1 || r > 5)) return fail('Rate all six criteria from 1 to 5.');
      const evaluation: Evaluation = { internId, ratings: { ...data.ratings }, comments: data.comments.trim(), finalized: finalize, finalizedAt: finalize ? timestamp() : null };
      set({ evaluations: [...state.evaluations.filter(e => e.internId !== internId), evaluation], notifications: finalize ? [...state.notifications, studentNotice(internId, 'Your performance evaluation is now available.', '/student/evaluation')] : state.notifications });
      return ok();
    }),
    requestRecord: internId => execute(state => {
      if (!canActAsIntern(state, internId)) return fail(denied);
      const intern = state.interns.find(i => i.id === internId);
      if (!intern) return fail('Intern not found.');
      if (state.recordRequests.some(r => r.internId === internId && (r.status === 'requested' || r.status === 'issued'))) return fail('You already have a pending or issued record.');
      if (!getEligibility(intern, state.attendance, state.requirementDefs, state.requirementSubs, state.evaluations).eligible) return fail('Complete your required hours, approved requirements and finalized evaluation first.');
      const record: RecordRequest = { id: id(), internId, status: 'requested', declineReason: null, requestedAt: timestamp(), issuedAt: null };
      set({ recordRequests: [...state.recordRequests, record], notifications: [...state.notifications, supervisorNotice(`${intern.name} requested an internship record.`, '/supervisor/records')] });
      return ok(record);
    }),
    reviewRecord: (recordId, decision, reason) => execute(state => {
      if (!canSupervise(state)) return fail(denied);
      const record = state.recordRequests.find(r => r.id === recordId);
      if (!record || record.status !== 'requested') return fail('This record is not awaiting review.');
      if (decision === 'decline' && !reason?.trim()) return fail('Add a reason for declining this request.');
      const intern = state.interns.find(i => i.id === record.internId);
      if (!intern) return fail('Intern not found.');
      if (decision === 'issue' && !getEligibility(intern, state.attendance, state.requirementDefs, state.requirementSubs, state.evaluations).eligible) return fail('The intern does not meet all record eligibility conditions.');
      const updated: RecordRequest = { ...record, status: decision === 'issue' ? 'issued' : 'declined', declineReason: decision === 'decline' ? reason!.trim() : null, issuedAt: decision === 'issue' ? timestamp() : null };
      set({ recordRequests: state.recordRequests.map(r => r.id === recordId ? updated : r), notifications: [...state.notifications, studentNotice(record.internId, `Your internship record was ${updated.status}.`, '/student/records')] });
      return ok();
    }),
    markNotificationRead: notificationId => execute(state => {
      if (!state.notifications.some(n => n.id === notificationId && ownsNotification(state, n))) return fail('Notification not found.');
      set({ notifications: state.notifications.map(n => n.id === notificationId ? { ...n, read: true } : n) });
      return ok();
    }),
    markAllNotificationsRead: () => execute(state => {
      if (!state.session.role) return fail(denied);
      set({ notifications: state.notifications.map(n => ownsNotification(state, n) ? { ...n, read: true } : n) });
      return ok();
    }),
  };
});

function onStorage(event: StorageEvent) {
  if (event.storageArea === window.localStorage && (event.key === DATA_KEY || event.key === null)) refreshFromStorage?.();
}
function onVisible() {
  if (document.visibilityState === 'visible') refreshFromStorage?.();
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', onStorage);
  window.addEventListener('focus', refreshFromStorage!);
  document.addEventListener('visibilitychange', onVisible);
  import.meta.hot?.dispose(() => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('focus', refreshFromStorage!);
    document.removeEventListener('visibilitychange', onVisible);
  });
}
