import type { Attendance, Intern, Submission, Task } from '../types';
import { daysAgo, localDate } from './format';

export function getHours(intern: Intern, attendance: Attendance[]) {
  const entries = attendance.filter(a => a.internId === intern.id && a.timeOut !== null);
  const approved = entries.filter(a => a.status === 'approved').reduce((sum, a) => sum + a.hours, 0);
  const pending = entries.filter(a => a.status === 'pending').reduce((sum, a) => sum + a.hours, 0);
  const required = intern.requiredHours;
  return { approved, pending, recorded: approved + pending, required, remaining: Math.max(0, required - approved), percent: required > 0 ? Math.min(100, approved / required * 100) : 0 };
}

export function isTaskAssigned(task: Task, internId: string): boolean {
  return task.assignedTo === 'all' || task.assignedTo.includes(internId);
}

export function getLatestSubmission(submissions: Submission[], taskId: string, internId: string): Submission | undefined {
  let latest: Submission | undefined;
  for (const submission of submissions) {
    if (submission.taskId === taskId && submission.internId === internId && (!latest || submission.version > latest.version)) {
      latest = submission;
    }
  }
  return latest;
}

export function isTaskOverdue(task: Task, internId: string, submissions: Submission[], today = localDate()): boolean {
  return isTaskAssigned(task, internId) && task.dueDate < today && getLatestSubmission(submissions, task.id, internId)?.status !== 'approved';
}

export function getRiskReasons(intern: Intern, attendance: Attendance[], tasks: Task[], submissions: Submission[], now = new Date()): string[] {
  const reasons: string[] = [];
  const today = localDate(now);
  if (tasks.some(task => isTaskOverdue(task, intern.id, submissions, today))) reasons.push('Overdue task');
  // Interns who already met their required hours no longer need daily attendance.
  if (getHours(intern, attendance).remaining > 0 && intern.startDate <= daysAgo(3, now) && !attendance.some(a => a.internId === intern.id && a.date >= daysAgo(2, now) && a.date <= today && a.status !== 'rejected')) reasons.push('No attendance in the last 3 days');
  if (tasks.some(task => {
    const submission = getLatestSubmission(submissions, task.id, intern.id);
    return submission?.status === 'returned' && new Date(submission.returnedAt ?? submission.submittedAt).getTime() < now.getTime() - 3 * 86400000;
  })) reasons.push('Returned work not resubmitted for over 3 days');
  return reasons;
}
