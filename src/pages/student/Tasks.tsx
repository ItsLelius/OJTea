import { Pagination, usePagination } from '../../components/Pagination';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/Layout';
import { Banner, Button, Card, EmptyState, Field, Input, Select, StatusBadge, Textarea } from '../../components/ui';
import { MethodLabel, SubmissionHistory, TaskInfo } from '../../components/TaskInfo';
import { useOJTeaStore } from '../../store';
import { useAction } from '../../hooks/useAction';
import { getLatestSubmission, isTaskAssigned, isTaskOverdue } from '../../lib/hours';
import { formatDate } from '../../lib/format';
import { validateSubmission } from '../../lib/validate';
import type { Submission, Task } from '../../types';

export default function TaskList() {
  const state = useOJTeaStore();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const internId = state.session.userId ?? '';
  const assigned = state.tasks.filter(task => isTaskAssigned(task, internId)).map(task => ({ task, latest: getLatestSubmission(state.submissions, task.id, internId), overdue: isTaskOverdue(task, internId, state.submissions) })).sort((a,b) => a.task.dueDate.localeCompare(b.task.dueDate));
  const visible = assigned.filter(({task, latest, overdue}) => (filter === 'all' || (filter === 'overdue' ? overdue : (latest?.status ?? 'not-submitted') === filter)) && `${task.title} ${task.instructions}`.toLowerCase().includes(search.trim().toLowerCase()));
  const pagination=usePagination(visible,`${search}:${filter}`,6);
  return <><PageHeader title="Tasks" description="View assignments, submit your work, and follow supervisor feedback." tips={['Submit a shareable link for each task.', 'Returned work can be revised and resubmitted.']}/>
    <Card className="oj-content-stack">
      <div className="oj-task-filters"><Field label="Search tasks"><Input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by title or instructions"/></Field><Field label="Status"><Select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All tasks</option><option value="not-submitted">Not submitted</option><option value="submitted">Submitted</option><option value="returned">Returned</option><option value="approved">Approved</option><option value="overdue">Overdue</option></Select></Field></div>
      <p className="secondary-text">{visible.length} of {assigned.length} assigned tasks</p>
      {visible.length ? <ul className="oj-dash-list">{pagination.items.map(({task,latest,overdue})=><li key={task.id}><Link className="oj-dash-row" to={`/student/tasks/${task.id}`}><div className="oj-task-copy"><strong>{task.title}</strong><p className="secondary-text">Due {formatDate(task.dueDate)}</p><MethodLabel method={task.method}/></div><div className="oj-task-badges"><StatusBadge status={latest?.status ?? 'not-submitted'}/>{overdue && <StatusBadge status="overdue"/>}</div></Link></li>)}</ul> : <EmptyState title={assigned.length ? 'No matching tasks' : 'No assigned tasks'} description={assigned.length ? 'Try another search or status.' : 'Assignments from your supervisor will appear here.'} action={assigned.length ? <Button variant="secondary" onClick={()=>{setSearch('');setFilter('all');}}>Clear filters</Button> : undefined}/>}
      <Pagination {...pagination}/>
    </Card>
  </>;
}

function SubmissionForm({ task, internId, previous }: { task: Task; internId: string; previous?: Submission }) {
  const [title, setTitle] = useState(previous?.title ?? '');
  const [url, setUrl] = useState(previous?.url ?? '');
  const [note, setNote] = useState(previous?.note ?? '');
  const [attempted, setAttempted] = useState(false);
  const action = useAction(useOJTeaStore(s=>s.submitTask), {successMessage: previous ? 'Revised work submitted.' : 'Work submitted for review.'});
  const busy = action.status === 'loading';
  const errors = validateSubmission({title, url, note});
  return <Card className="oj-content-stack"><h2>{previous ? 'Resubmit work' : 'Submit work'}</h2>
    {previous && <Banner tone="warning" title="Revision requested">{previous.comment || 'Review the previous version before resubmitting.'}</Banner>}
    <form className="oj-content-stack" noValidate onSubmit={async e=>{e.preventDefault();setAttempted(true);if(Object.keys(errors).length || busy)return;await action.run(task.id,internId,{title:title.trim(),url:url.trim(),note});}}>
      <Field label="Submission title" required error={attempted ? errors.title : undefined}><Input value={title} disabled={busy} onChange={e=>setTitle(e.target.value)}/></Field>
      <Field label="Submission link" required error={attempted ? errors.url : undefined} hint="Enter a full HTTP or HTTPS link without spaces."><Input type="url" value={url} disabled={busy} onChange={e=>setUrl(e.target.value)} placeholder="https://example.com/my-work"/></Field>
      <Field label="Note" hint={`${note.length}/300 characters, optional`} error={attempted ? errors.note : undefined}><Textarea maxLength={300} value={note} disabled={busy} onChange={e=>setNote(e.target.value)}/></Field>
      {action.error && <Banner tone="error">{action.error}</Banner>}
      <Button type="submit" loading={busy}>{previous ? `Resubmit as version ${previous.version + 1}` : 'Submit work'}</Button>
    </form>
  </Card>;
}

export function TaskDetail() {
  const { id } = useParams();
  const state = useOJTeaStore();
  const internId = state.session.userId ?? '';
  const task = state.tasks.find(t=>t.id===id && isTaskAssigned(t,internId));
  if (!task) return <><PageHeader title="Task unavailable" back="/student/tasks"/><Card><EmptyState title="Task not found" description="This task may not exist or may not be assigned to your account."/></Card></>;
  const history = state.submissions.filter(s=>s.taskId===task.id && s.internId===internId);
  const latest = getLatestSubmission(history,task.id,internId);
  return <><PageHeader title={task.title} description={`Due ${formatDate(task.dueDate)}`} back="/student/tasks" tips={['Check the submission method and destination instructions.', 'Previous versions and supervisor comments are retained.']}/><div className="oj-content-stack">
    <TaskInfo task={task}/><Card className="oj-content-stack"><div className="oj-dash-heading"><h2>Submission status</h2><div className="oj-task-badges"><StatusBadge status={latest?.status ?? 'not-submitted'}/>{isTaskOverdue(task,internId,state.submissions) && <StatusBadge status="overdue"/>}</div></div>
    {latest?.status === 'approved' ? <Banner tone="success">Your work was approved. No further submission is needed.</Banner> : latest?.status === 'submitted' ? <Banner>Version {latest.version} is awaiting supervisor review.</Banner> : latest?.status === 'returned' ? <Banner tone="warning">Revise your work using the supervisor comment below.</Banner> : <p className="secondary-text">You have not submitted work for this task.</p>}
    {latest?.comment && <p className="oj-task-copy"><strong>Supervisor comment: </strong>{latest.comment}</p>}</Card>
    {(!latest || latest.status === 'returned') && <SubmissionForm key={`${task.id}-${internId}-${latest?.id ?? 'new'}`} task={task} internId={internId} previous={latest}/>}
    <Card className="oj-content-stack"><h2>Version history</h2><SubmissionHistory submissions={history}/></Card>
  </div></>;
}
