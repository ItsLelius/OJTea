import { Pagination, usePagination } from '../../components/Pagination';
import { ProfileAvatar } from '../../components/ProfileAvatar';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/Layout';
import { Banner, Button, Card, EmptyState, Field, Input, Modal, Select, StatusBadge, Textarea } from '../../components/ui';
import { ExternalTaskLink, MethodLabel, SubmissionHistory, TaskInfo } from '../../components/TaskInfo';
import { useOJTeaStore } from '../../store';
import { useAction } from '../../hooks/useAction';
import { getLatestSubmission, isTaskAssigned, isTaskOverdue } from '../../lib/hours';
import { formatDate, localDate } from '../../lib/format';
import { validateDate, validateRequired, validateUrl } from '../../lib/validate';
import type { Submission, SubmissionMethod } from '../../types';

export default function TaskList() {
  const state = useOJTeaStore();
  const navigate = useNavigate();
  const [search,setSearch] = useState('');
  const [filter,setFilter] = useState('all');
  const tasks = state.tasks.map(task=>{
    const assigned = state.interns.filter(i=>isTaskAssigned(task,i.id));
    const latest = assigned.map(i=>getLatestSubmission(state.submissions,task.id,i.id));
    return {task, count:assigned.length, pending:latest.filter(s=>s?.status==='submitted').length, approved:latest.filter(s=>s?.status==='approved').length, overdue:assigned.filter(i=>isTaskOverdue(task,i.id,state.submissions)).length};
  }).sort((a,b)=>a.task.dueDate.localeCompare(b.task.dueDate));
  const visible = tasks.filter(t=>t.task.title.toLowerCase().includes(search.trim().toLowerCase()) && (filter==='all' || (filter==='pending' ? t.pending>0 : filter==='overdue' ? t.overdue>0 : t.count>0 && t.approved===t.count)));
  const pagination=usePagination(visible,`${search}:${filter}`,6);
  return <><PageHeader title="Tasks" description="Assign work and review intern submissions." action={<Button onClick={()=>navigate('/supervisor/tasks/new')}>New task</Button>} tips={['Assign a task to all interns or selected interns.', 'Review only the latest submitted version.']}/>
    <Card className="oj-content-stack"><div className="oj-task-filters"><Field label="Search tasks"><Input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by title"/></Field><Field label="Filter"><Select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All tasks</option><option value="pending">Awaiting review</option><option value="overdue">Overdue work</option><option value="completed">All approved</option></Select></Field></div><p className="secondary-text">{visible.length} of {tasks.length} tasks</p>
    {visible.length ? <ul className="oj-dash-list">{pagination.items.map(({task,count,pending,approved,overdue})=><li key={task.id}><Link className="oj-dash-row" to={`/supervisor/tasks/${task.id}`}><div className="oj-task-copy"><strong>{task.title}</strong><p className="secondary-text">Due {formatDate(task.dueDate)}, {count} assigned</p><MethodLabel method={task.method}/></div><div className="oj-task-badges"><span className="secondary-text">{approved}/{count} approved</span>{pending>0 && <StatusBadge status={`${pending} awaiting review`}/>}{overdue>0 && <span className="text-danger text-sm">{overdue} overdue</span>}</div></Link></li>)}</ul> : <EmptyState title={tasks.length?'No matching tasks':'No tasks yet'} description={tasks.length?'Try another search or filter.':'Create the first assignment for your interns.'} action={<Button variant="secondary" onClick={()=>{if(tasks.length){setSearch('');setFilter('all');}else navigate('/supervisor/tasks/new');}}>{tasks.length?'Clear filters':'Create task'}</Button>}/>}
      <Pagination {...pagination}/>
    </Card>
  </>;
}

export function NewTask() {
  const interns = useOJTeaStore(s=>s.interns);
  const navigate = useNavigate();
  const action = useAction(useOJTeaStore(s=>s.createTask),{successMessage:'Task created and assigned.'});
  const [title,setTitle]=useState(''); const [instructions,setInstructions]=useState(''); const [dueDate,setDueDate]=useState(localDate());
  const [method,setMethod]=useState<SubmissionMethod>('file-link'); const [destination,setDestination]=useState('');
  const [scope,setScope]=useState<'all'|'selected'>('all'); const [selected,setSelected]=useState<string[]>([]); const [attempted,setAttempted]=useState(false);
  const busy=action.status==='loading';
  const validSelected=selected.filter(id=>interns.some(i=>i.id===id));
  const errors={title:validateRequired(title,'a task title'),instructions:validateRequired(instructions,'task instructions'),dueDate:validateDate(dueDate,'today-or-future'),destination:destination.trim()?validateUrl(destination.trim()):null,assigned:!(scope==='all'?interns.length:validSelected.length)?'Select at least one registered intern.':null};
  return <><PageHeader title="New task" description="Choose the assignment, submission method, and recipients." back="/supervisor/tasks"/><Card className="oj-content-stack"><form className="oj-content-stack" noValidate onSubmit={async e=>{e.preventDefault();setAttempted(true);if(busy||Object.values(errors).some(Boolean))return;const result=await action.run({title:title.trim(),instructions:instructions.trim(),dueDate,method,assignedTo:scope==='all'?'all':validSelected,destinationUrl:destination.trim()||undefined});if(result.ok&&result.data)navigate(`/supervisor/tasks/${result.data.id}`,{replace:true});}}>
    <Field label="Task title" required error={attempted?errors.title:null}><Input value={title} disabled={busy} onChange={e=>setTitle(e.target.value)}/></Field>
    <Field label="Instructions" required error={attempted?errors.instructions:null}><Textarea rows={6} value={instructions} disabled={busy} onChange={e=>setInstructions(e.target.value)} /></Field>
    <Field label="Due date" required error={attempted?errors.dueDate:null}><Input type="date" min={localDate()} value={dueDate} disabled={busy} onChange={e=>setDueDate(e.target.value)}/></Field>
    <Field label="Submission method"><Select value={method} disabled={busy} onChange={e=>{const value=e.target.value;if(value==='file-link'||value==='repository'||value==='external')setMethod(value);}}><option value="file-link">File link</option><option value="repository">Repository</option><option value="external">External platform</option></Select></Field>
    <Field label="Destination URL" hint="Optional. Provide a website, repository, or folder link." error={attempted?errors.destination:null}><Input type="url" value={destination} disabled={busy} onChange={e=>setDestination(e.target.value)} placeholder="https://example.com/assignment"/></Field>
    <fieldset className="oj-task-assignment" disabled={busy}><legend className="font-semibold">Assign to</legend><label className="oj-task-choice"><input type="radio" name="assignment" checked={scope==='all'} onChange={()=>setScope('all')}/> All interns ({interns.length})</label><label className="oj-task-choice"><input type="radio" name="assignment" checked={scope==='selected'} onChange={()=>setScope('selected')}/> Selected interns</label>{scope==='selected' && <div className="oj-task-choices">{interns.map(i=><label key={i.id} className="oj-task-choice"><input type="checkbox" checked={validSelected.includes(i.id)} onChange={e=>setSelected(old=>e.target.checked?[...new Set([...old,i.id])]:old.filter(id=>id!==i.id))}/><span>{i.name}<span className="secondary-text block text-sm">{i.email}</span></span></label>)}<p className="secondary-text">{validSelected.length} selected</p></div>}{attempted&&errors.assigned&&<p className="oj-field-error" role="alert">{errors.assigned}</p>}</fieldset>
    {action.error&&<Banner tone="error">{action.error}</Banner>}<div className="oj-action-row"><Button variant="secondary" disabled={busy} onClick={()=>navigate('/supervisor/tasks')}>Cancel</Button><Button type="submit" loading={busy}>Create task</Button></div>
    </form></Card></>;
}

type Decision = { submission:Submission; name:string; type:'approve'|'return' };
function ReviewDialog({decision,onClose}:{decision:Decision;onClose:()=>void}) {
  const [comment,setComment]=useState(''); const [attempted,setAttempted]=useState(false);
  const action=useAction(useOJTeaStore(s=>s.reviewSubmission),{successMessage:decision.type==='approve'?'Submission approved.':'Submission returned for revision.'});
  const busy=action.status==='loading'; const error=decision.type==='return'&&!comment.trim()?'Add a comment explaining what to revise.':null;
  const formId='oj-task-review-form';
  return <Modal open onClose={()=>{if(!busy)onClose();}} title={decision.type==='approve'?'Approve submission?':'Return for revision?'} description={`${decision.name}, Version ${decision.submission.version}`} footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" form={formId} loading={busy} variant={decision.type==='return'?'destructive':'primary'}>{decision.type==='approve'?'Approve':'Return for revision'}</Button></>}>
    <form id={formId} className="oj-content-stack" noValidate onSubmit={async e=>{e.preventDefault();setAttempted(true);if(error||busy)return;const result=await action.run(decision.submission.id,decision.type,comment);if(result.ok)onClose();}}><Field label={decision.type==='return'?'Revision comment':'Approval comment'} required={decision.type==='return'} error={attempted?error:null} hint={decision.type==='return'?'Tell the intern what needs to change.':'Optional feedback.'}><Textarea disabled={busy} value={comment} onChange={e=>setComment(e.target.value)}/></Field>{action.error&&<Banner tone="error">{action.error}</Banner>}</form>
  </Modal>;
}

export function TaskDetail() {
  const {id}=useParams(); const state=useOJTeaStore(); const [filter,setFilter]=useState('all'); const [decision,setDecision]=useState<Decision|null>(null);
  const task=state.tasks.find(t=>t.id===id);
  const assigned=task?state.interns.filter(i=>isTaskAssigned(task,i.id)).map(intern=>({intern,latest:getLatestSubmission(state.submissions,task.id,intern.id),history:state.submissions.filter(s=>s.taskId===task.id&&s.internId===intern.id)})):[];
  const visible=assigned.filter(({latest})=>filter==='all'||(latest?.status??'not-submitted')===filter);
  const pagination=usePagination(visible,`${id}-${filter}`,3);
  if(!task)return <><PageHeader title="Task unavailable" back="/supervisor/tasks"/><Card><EmptyState title="Task not found" description="Return to the task list to choose an assignment."/></Card></>;
  return <><PageHeader title={task.title} description={`${assigned.length} assigned, Due ${formatDate(task.dueDate)}`} back="/supervisor/tasks" tips={['Return work with a clear revision comment.','Only the latest submitted version can be reviewed.']}/><div className="oj-content-stack"><TaskInfo task={task}/><Card className="oj-content-stack"><div className="oj-dash-heading"><h2>Intern submissions</h2><span className="secondary-text">{assigned.filter(a=>a.latest?.status==='submitted').length} awaiting review</span></div><Field label="Status"><Select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All assigned interns</option><option value="not-submitted">Not submitted</option><option value="submitted">Awaiting review</option><option value="returned">Returned</option><option value="approved">Approved</option></Select></Field>
  {visible.length? <div className="oj-content-stack">{pagination.items.map(({intern,latest,history})=><section key={intern.id} className="oj-task-review"><div className="oj-dash-heading"><div className="oj-profile-inline"><ProfileAvatar id={intern.id} name={intern.name}/><h3>{intern.name}</h3></div><div className="oj-task-badges"><StatusBadge status={latest?.status??'not-submitted'}/>{isTaskOverdue(task,intern.id,state.submissions)&&<StatusBadge status="overdue"/>}</div></div>{latest?<><p className="oj-task-copy"><strong>{latest.title}</strong>, Version {latest.version}</p><p className="secondary-text">Submitted {formatDate(latest.submittedAt)}</p><ExternalTaskLink url={latest.url} label="Open submitted work"/>{latest.note&&<p className="oj-task-copy">Note: {latest.note}</p>}{latest.comment&&<div className="oj-task-comment"><strong>Review comment</strong><p className="oj-task-copy">{latest.comment}</p></div>}{latest.status==='submitted'&&<div className="oj-action-row"><Button onClick={()=>setDecision({submission:latest,name:intern.name,type:'approve'})}>Approve</Button><Button variant="destructive" onClick={()=>setDecision({submission:latest,name:intern.name,type:'return'})}>Return for revision</Button></div>}<details><summary>Version history ({history.length})</summary><SubmissionHistory submissions={history}/></details></>:<p className="secondary-text">No work submitted yet.</p>}</section>)}</div>:<EmptyState title="No matching submissions" description="Choose another status to see assigned interns." action={<Button variant="secondary" onClick={()=>setFilter('all')}>Show all</Button>}/>}<Pagination {...pagination}/></Card></div>{decision&&<ReviewDialog key={`${decision.submission.id}-${decision.type}`} decision={decision} onClose={()=>setDecision(null)}/>}</>;
}
