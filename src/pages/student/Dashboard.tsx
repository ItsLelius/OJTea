import { Link } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, Clock, ListTodo, XCircle } from 'lucide-react';
import { PageHeader } from '../../components/Layout';
import { Banner, Button, Card, EmptyState, ProgressRing, StatusBadge } from '../../components/ui';
import { useOJTeaStore } from '../../store';
import { useAction } from '../../hooks/useAction';
import { getHours, getLatestSubmission, isTaskAssigned, isTaskOverdue } from '../../lib/hours';
import { getEligibility } from '../../lib/eligibility';
import { formatDate, formatHours, formatTime, localDate } from '../../lib/format';

export default function Dashboard() {
  const state = useOJTeaStore();
  const intern = state.interns.find(i => i.id === state.session.userId);
  const timeIn = useAction(state.timeIn, { successMessage: 'Time In recorded.' });
  const timeOut = useAction(state.timeOut, { successMessage: entry => entry?.status === 'rejected' ? 'Missed Time Out closed. Please request a correction.' : 'Time Out recorded. Your supervisor will review your attendance.' });
  if (!intern) return <Card><EmptyState title="Intern not found" description="Sign in with a registered account."/></Card>;
  const today = localDate();
  const hours = getHours(intern, state.attendance);
  const eligibility = getEligibility(intern, state.attendance, state.requirementDefs, state.requirementSubs, state.evaluations);
  const open = state.attendance.find(a => a.internId === intern.id && a.timeOut === null);
  const todayEntries = state.attendance.filter(a => a.internId === intern.id && a.date === today && a.timeOut !== null);
  const tasks = state.tasks.filter(t => isTaskAssigned(t, intern.id)).map(task => ({ task, submission: getLatestSubmission(state.submissions, task.id, intern.id) }));
  const outstanding = tasks.filter(t => t.submission?.status !== 'approved');
  const deadlines = outstanding.filter(t => t.task.dueDate >= today).sort((a,b) => a.task.dueDate.localeCompare(b.task.dueDate));
  const feedback = [
    ...state.journals.filter(j => j.internId === intern.id && j.status === 'reviewed' && j.feedback).map(j => ({ id: j.id, title: `Journal, ${formatDate(j.date)}`, message: j.feedback ?? '', date: j.date, link: '/student/journals' })),
    ...tasks.filter(t => t.submission?.status === 'returned').map(({task,submission}) => ({ id: task.id, title: task.title, message: submission?.comment ?? 'Revision requested.', date: submission?.returnedAt ?? submission?.submittedAt ?? '', link: `/student/tasks/${task.id}` })),
    ...state.requirementSubs.filter(r => r.internId === intern.id && r.status === 'returned').map(r => ({id:r.id, title:state.requirementDefs.find(d=>d.id===r.requirementId)?.name ?? 'Requirement', message:r.comment ?? 'Revision requested.', date:'', link:'/student/requirements'})),
  ].sort((a,b)=>b.date.localeCompare(a.date));
  const busy = timeIn.status === 'loading' || timeOut.status === 'loading';
  const notStarted = intern.startDate > today;
  return <><PageHeader title={`Welcome, ${intern.name.split(' ')[0]}.`} description={`${intern.company}, ${formatDate(today)}`} tips={['Only approved hours count toward completion.','Use Time In and Time Out to record attendance.','Check tasks and requirements for supervisor feedback.']}/>
    <div className="oj-content-stack">
      <div className="oj-content-grid">
        <Card className="oj-content-stack"><div className="oj-dash-heading"><h2>Internship progress</h2><span className="secondary-text">{Math.round(hours.percent)}%</span></div><ProgressRing approved={hours.approved} recorded={hours.recorded} required={hours.required}/><p className="secondary-text">{formatHours(hours.pending)} hours awaiting approval.</p></Card>
        <Card className="oj-content-stack"><div className="oj-dash-heading"><h2>Attendance</h2><CalendarCheck size={20} aria-hidden="true"/></div>
          {open ? <Banner title={open.date === today ? `Timed in at ${formatTime(open.timeIn)}` : 'Time Out was missed'} tone={open.date === today ? 'success' : 'warning'}>{open.date === today ? 'Remember to Time Out when you finish.' : `Your session from ${formatDate(open.date)} is still open. Time Out and request a correction.`}</Banner> : <Banner title={todayEntries.length ? 'Attendance recorded today' : 'Not timed in'}>{todayEntries.length ? `${todayEntries.length} completed session(s) today. You may start another non-overlapping session.` : 'Start your attendance when you begin work.'}</Banner>}
          <Button loading={busy} disabled={!open && notStarted} disabledReason={!open && notStarted ? `Internship starts ${formatDate(intern.startDate)}.` : undefined} onClick={() => void (open ? timeOut.run(intern.id) : timeIn.run(intern.id))}><Clock size={17}/>{open ? 'Time Out' : 'Time In'}</Button>
          {(open ? timeOut.error : timeIn.error) && <Banner tone="error">{open ? timeOut.error : timeIn.error}</Banner>}
          <Link className="oj-dash-link" to="/student/attendance">View attendance history</Link>
        </Card>
      </div>
      <div className="oj-content-grid">
        <Card className="oj-content-stack"><div className="oj-dash-heading"><h2>Upcoming deadlines</h2><Link className="oj-dash-link" to="/student/tasks">View tasks</Link></div>{deadlines.length ? <ul className="oj-dash-list">{deadlines.slice(0,5).map(({task,submission})=><li key={task.id}><Link className="oj-dash-row" to={`/student/tasks/${task.id}`}><div className="min-w-0"><strong>{task.title}</strong><p className="secondary-text">Due {formatDate(task.dueDate)}</p></div><StatusBadge status={submission?.status ?? 'not-submitted'}/></Link></li>)}</ul> : <EmptyState icon={CalendarCheck} title="No upcoming deadlines" description="New assigned deadlines will appear here."/>}</Card>
        <Card className="oj-content-stack"><div className="oj-dash-heading"><h2>Pending tasks</h2><span className="secondary-text">{outstanding.length}</span></div>{outstanding.length ? <ul className="oj-dash-list">{outstanding.map(({task,submission})=><li key={task.id}><Link className="oj-dash-row" to={`/student/tasks/${task.id}`}><div className="min-w-0"><strong>{task.title}</strong><p className="secondary-text">Due {formatDate(task.dueDate)}</p></div><StatusBadge status={isTaskOverdue(task,intern.id,state.submissions,today) ? 'overdue' : submission?.status ?? 'not-submitted'}/></Link></li>)}</ul> : <EmptyState icon={ListTodo} title="No pending tasks" description="You're up to date with your assigned work."/>}</Card>
      </div>
      <div className="oj-content-grid">
        <Card className="oj-content-stack"><div className="oj-dash-heading"><h2>Recent feedback</h2><Link className="oj-dash-link" to="/student/journals">Journals</Link></div>{feedback.length ? <ul className="oj-dash-list">{feedback.slice(0,5).map(item=><li key={item.id}><Link className="oj-dash-row" to={item.link}><div className="min-w-0"><strong>{item.title}</strong><p className="secondary-text break-words">{item.message}</p></div></Link></li>)}</ul> : <EmptyState title="No feedback yet" description="Supervisor comments will appear after your work is reviewed."/>}</Card>
        <Card className="oj-content-stack"><div className="oj-dash-heading"><h2>Requirements</h2><Link className="oj-dash-link" to="/student/requirements">View checklist</Link></div><p className="text-2xl font-semibold">{eligibility.approvedRequirements} / {eligibility.totalRequirements}</p><progress className="oj-dash-progress" aria-label="Approved requirements" max={Math.max(1,eligibility.totalRequirements)} value={eligibility.approvedRequirements}/><p className="secondary-text">Requirements approved by your supervisor.</p></Card>
      </div>
      <Card className="oj-content-stack"><div className="oj-dash-heading"><h2>Internship record eligibility</h2><Link className="oj-dash-link" to="/student/records">View records</Link></div><Banner tone={eligibility.eligible ? 'success' : 'info'}>{eligibility.eligible ? 'You meet all the conditions for an internship record.' : 'Complete all the conditions below before requesting a record.'}</Banner><ul className="space-y-2">{eligibility.conditions.map(c=><li className="flex items-center gap-2" key={c.id}>{c.met ? <CheckCircle2 size={18} className="text-success"/> : <XCircle size={18} className="text-label-2"/>}<span>{c.label} — {c.met ? 'Met' : 'Not met'}</span></li>)}</ul></Card>
    </div></>;
}
