import { ExternalLink, FileText, GitBranch, Globe } from 'lucide-react';
import type { Submission, SubmissionMethod, Task } from '../types';
import { formatDate, formatTime } from '../lib/format';
import { validateUrl } from '../lib/validate';
import { Card, EmptyState, InlineHint, StatusBadge } from './ui';

const methods = {
  'file-link': { label: 'File link', icon: FileText, instruction: 'Upload your work to a file-sharing service and submit its shareable link.' },
  repository: { label: 'Repository', icon: GitBranch, instruction: 'Submit a link to your repository, branch, pull request, or other assigned code artifact.' },
  external: { label: 'External platform', icon: Globe, instruction: 'Complete the work on the assigned platform and submit its shareable result link.' },
} as const;

export function MethodLabel({ method }: { method: SubmissionMethod }) {
  const item = methods[method];
  const Icon = item.icon;
  return <span className="oj-task-method"><Icon size={18} aria-hidden="true" />{item.label}</span>;
}

export function ExternalTaskLink({ url, label = 'Open link' }: { url: string; label?: string }) {
  if (validateUrl(url)) return <span className="secondary-text">Invalid link</span>;
  return <a className="oj-task-link" href={url} target="_blank" rel="noopener noreferrer">{label}<ExternalLink size={16} aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>;
}

export function TaskInfo({ task }: { task: Task }) {
  return <Card className="oj-content-stack">
    <div className="oj-dash-heading"><h2>Task instructions</h2><MethodLabel method={task.method}/></div>
    <p className="secondary-text">Due {formatDate(task.dueDate)}</p>
    <p className="oj-task-copy">{task.instructions}</p>
    <div className="oj-task-method-card"><strong>How to submit</strong><p>{methods[task.method].instruction}</p>
      {task.destinationUrl ? <><ExternalTaskLink url={task.destinationUrl} label="Open destination"/><p className="oj-task-copy secondary-text">{task.destinationUrl}</p></> : <p className="secondary-text">No destination link provided.</p>}
      <InlineHint>External links open a new tab. Only shareable links are stored; no files are uploaded.</InlineHint>
    </div>
  </Card>;
}

export function SubmissionHistory({ submissions }: { submissions: Submission[] }) {
  const ordered = [...submissions].sort((a, b) => b.version - a.version);
  if (!ordered.length) return <EmptyState title="No submissions yet" description="Submitted versions and review comments will appear here."/>;
  return <ol className="oj-task-history">{ordered.map((submission, index) => <li key={submission.id}>
    <div className="oj-dash-heading"><strong>Version {submission.version}{index === 0 ? ', Latest' : ''}</strong><StatusBadge status={submission.status}/></div>
    <p className="secondary-text">{formatDate(submission.submittedAt)}, {formatTime(submission.submittedAt)}</p>
    <p className="oj-task-copy font-medium">{submission.title}</p>
    <ExternalTaskLink url={submission.url} label="Open submitted work"/>
    <p className="secondary-text oj-task-copy">{submission.url}</p>
    {submission.note && <p className="oj-task-copy">Note: {submission.note}</p>}
    {submission.comment && <div className="oj-task-comment"><strong>Supervisor comment</strong><p className="oj-task-copy">{submission.comment}</p></div>}
  </li>)}</ol>;
}
