import { Link } from 'react-router-dom';
import { AlertTriangle, CalendarCheck, CheckCircle2, ChevronRight, ClipboardCheck, FileText, ListTodo, BookOpen, Clock, Users, Bell, ArrowUpRight, Plus } from 'lucide-react';
import { Pagination, usePagination } from '../../components/Pagination';
import { ProfileAvatar } from '../../components/ProfileAvatar';
import { PageHeader } from '../../components/Layout';
import { Card, EmptyState, ProgressBar } from '../../components/ui';
import { useOJTeaStore } from '../../store';
import { getHours, getLatestSubmission, getRiskReasons } from '../../lib/hours';
import { formatDate, formatHours, localDate, plural } from '../../lib/format';
import './Dashboard.css';

export default function Dashboard() {
  const state = useOJTeaStore();
  const supervisor = state.supervisors.find(s=>s.id===state.session.userId);
  const pendingAttendance = state.attendance.filter(a=>a.status==='pending' && a.timeOut!==null && a.correction?.status!=='pending').length;
  const corrections = state.attendance.filter(a=>a.correction?.status==='pending').length;
  const journals = state.journals.filter(j=>j.status==='submitted').length;
  const submissions = state.submissions.filter(s=>s.status==='submitted' && getLatestSubmission(state.submissions,s.taskId,s.internId)?.id===s.id).length;
  const requirements = state.requirementSubs.filter(s=>s.status==='submitted').length;
  const records = state.recordRequests.filter(r=>r.status==='requested').length;
  const progress = state.interns.map(intern=>({intern,hours:getHours(intern,state.attendance),reasons:getRiskReasons(intern,state.attendance,state.tasks,state.submissions)}));
  const risks = progress.filter(p=>p.reasons.length>0).sort((a,b)=>b.reasons.length-a.reasons.length || a.intern.name.localeCompare(b.intern.name));
  const riskPage = usePagination(risks, 'risk', 3);
  const progressPage = usePagination(progress, 'progress', 5);
  if (!supervisor) return <Card><EmptyState title="Supervisor not found" description="Sign in with the registered supervisor account."/></Card>;
  const activity = state.notifications.filter(n=>n.recipientRole==='supervisor' && (n.recipientId===supervisor.id||n.recipientId==='all-supervisors')).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,6);
  const queues = [
    { label: 'Attendance', singular: 'attendance entry', pluralForm: 'attendance entries', count: pendingAttendance, link: '/supervisor/attendance', icon: CalendarCheck, tone: 'warning' },
    { label: 'Corrections', singular: 'correction', count: corrections, link: '/supervisor/attendance?view=corrections', icon: Clock, tone: 'warning' },
    { label: 'Journals', singular: 'journal', count: journals, link: '/supervisor/journals', icon: BookOpen, tone: 'info' },
    { label: 'Task submissions', singular: 'task submission', count: submissions, link: '/supervisor/tasks', icon: ListTodo, tone: 'info' },
    { label: 'Requirements', singular: 'requirement', count: requirements, link: '/supervisor/requirements', icon: ClipboardCheck, tone: 'info' },
    { label: 'Record requests', singular: 'record request', count: records, link: '/supervisor/records', icon: FileText, tone: 'info' },
  ];
  const total = queues.reduce((sum, item) => sum + item.count, 0);

  // Display-only aggregates calculated from existing hours; no business rules are changed.
  const totals = progress.reduce((sum, p) => ({approved:sum.approved+p.hours.approved, credited:sum.credited+Math.min(p.hours.approved,p.hours.required), required:sum.required+p.hours.required, remaining:sum.remaining+p.hours.remaining}), {approved:0,credited:0,required:0,remaining:0});
  const completed = progress.filter(p=>p.hours.remaining===0).length;
  const percent = totals.required ? Math.round(totals.credited/totals.required*100) : 0;
  const metrics = [
    {label:'Total interns',value:state.interns.length,detail:'Registered in your workspace',link:'/supervisor/interns',icon:Users,featured:true},
    {label:'Approved hours',value:formatHours(totals.approved),detail:'Across all interns',link:'/supervisor/attendance',icon:Clock},
    {label:'Interns at target',value:completed,detail:'Interns with required hours met',link:'/supervisor/interns',icon:CheckCircle2},
    {label:'Remaining hours',value:formatHours(totals.remaining),detail:'Still needed for completion',link:'/supervisor/interns',icon:CalendarCheck},
  ];
  return (
    <div className="oj-supervisor-dashboard">
      <PageHeader title="Dashboard" description={`Welcome, ${supervisor.name.split(' ')[0]}. ${supervisor.company}, ${formatDate(localDate())}`} tips={['Review the pending queues to keep intern progress current.','At-risk flags show reasons that need your attention.','Approved attendance counts toward internship completion.']} action={<Link className="sd-primary-action" to="/supervisor/tasks/new"><Plus size={18} aria-hidden="true"/> New task</Link>}/>
      <div className="sd-metrics" aria-label="Internship overview">
        {metrics.map(m=><Link to={m.link} className={`sd-metric ${m.featured?'sd-metric-featured':''}`} key={m.label}>
          <div className="sd-metric-top"><h2>{m.label}</h2><span className="sd-metric-arrow"><ArrowUpRight size={17} aria-hidden="true"/></span></div>
          <strong>{m.value}</strong><div className="sd-metric-note"><m.icon size={15} aria-hidden="true"/><span>{m.detail}</span></div>
        </Link>)}
      </div>
      <div className={`sd-bento sd-balanced ${riskPage.items.length>2?'sd-many-risks':''}`}>
          <Card className="sd-panel sd-queues">
            <div className="sd-panel-heading"><div><h2>Needs your attention</h2><p>Review pending internship work.</p></div><span className={`sd-total ${total?'sd-warning':'sd-success'}`}>{plural(total,'pending item')}</span></div>
            {total===0&&<div className="sd-all-clear"><CheckCircle2 size={18}/> All caught up.</div>}
            <ul className="sd-list sd-queue-list">{queues.map(item=><li className="sd-queue-row" key={item.label}>
              <span className={`sd-tile ${item.count?`sd-${item.tone}`:'sd-neutral'}`}><item.icon size={18} aria-hidden="true"/></span><span className="sd-queue-name">{item.label}<small>{plural(item.count,item.singular,item.pluralForm)} to review</small></span>
              <Link className={`sd-review-link ${item.count?'sd-review-active':''}`} to={item.link} aria-label={`Review ${item.label.toLowerCase()}, ${plural(item.count,item.singular,item.pluralForm)}`}>Review <ChevronRight size={14} aria-hidden="true"/></Link>
            </li>)}</ul>
          </Card>
          <Card className="sd-panel sd-hours-panel">
            <div className="sd-panel-heading"><div><h2>Internship progress</h2><p>Approved hours toward the combined target.</p></div><Link className="sd-review-link" to="/supervisor/attendance">Attendance <ChevronRight size={15} aria-hidden="true"/></Link></div>
            <div className="sd-hours-body">
              <div className="sd-gauge" role="img" aria-label={`${percent}% of required hours credited`}>
                <svg viewBox="0 0 240 144" aria-hidden="true"><defs><pattern id="sd-gauge-stripes" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="7" height="7" fill="#edf2ee"/><rect width="2" height="7" fill="#8caa99"/></pattern></defs><path d="M 22 124 A 98 98 0 0 1 218 124" pathLength="100" fill="none" stroke="url(#sd-gauge-stripes)" strokeWidth="23" strokeLinecap="round"/>{percent>0&&<path d="M 22 124 A 98 98 0 0 1 218 124" pathLength="100" fill="none" stroke="#217a52" strokeWidth="23" strokeLinecap="round" strokeDasharray={`${percent} 100`}/>}</svg>
                <div className="sd-gauge-label"><strong>{percent}%</strong><span>Hours credited</span></div>
              </div>
              <div className="sd-hours-legend">
                <div><span><i className="sd-legend-green"/> Approved hours</span><strong>{formatHours(totals.approved)} h</strong></div>
                <div><span><i className="sd-legend-stripe"/> Remaining hours</span><strong>{formatHours(totals.remaining)} h</strong></div>
                <div><span><i className="sd-legend-neutral"/> Required hours</span><strong>{formatHours(totals.required)} h</strong></div>
              </div>
            </div>
          </Card>
          <Card className={`sd-panel sd-risk ${risks.length?'sd-has-risk':''}`}>
            <div className="sd-panel-heading"><div><h2>At-risk interns</h2><p>{risks.length?`${plural(risks.length,'intern')} need${risks.length===1?'s':''} attention`:'No current risk flags'}</p></div><span className={`sd-tile ${risks.length?'sd-danger':'sd-success'}`}>{risks.length?<AlertTriangle size={20}/>:<CheckCircle2 size={20}/>}</span></div>
            {risks.length?<ul className="sd-risk-list">{riskPage.items.map(({intern,reasons})=><li className="sd-risk-row" key={intern.id}><div className="sd-risk-person"><ProfileAvatar id={intern.id} name={intern.name}/><strong>{intern.name}</strong><Link className="sd-review-link" to={`/supervisor/interns/${intern.id}`}>Open <ChevronRight size={14} aria-hidden="true"/></Link></div><ul className="sd-risk-reasons">{reasons.map(reason=><li key={reason}><AlertTriangle size={14}/>{reason}</li>)}</ul></li>)}</ul>:<div className="sd-all-clear"><CheckCircle2 size={20}/> All clear. No interns need extra attention.</div>}
            <Pagination {...riskPage}/>
          </Card>
          <Card className="sd-panel sd-progress-panel">
            <div className="sd-panel-heading"><div><h2>Intern progress</h2><p>{plural(progress.length,'intern')} in your workspace.</p></div><Link className="sd-review-link" to="/supervisor/interns">View all <ChevronRight size={15} aria-hidden="true"/></Link></div>
            {progress.length ? <ul className="sd-list sd-intern-list">{progressPage.items.map(({intern,hours,reasons})=>{
              const status = reasons.length?'at-risk':hours.remaining===0?'completed':hours.recorded===0?'new':'on-track';
              return <li key={intern.id}><Link className="sd-intern-row" to={`/supervisor/interns/${intern.id}`}>
                <div className="sd-intern-person"><ProfileAvatar id={intern.id} name={intern.name}/><div className="sd-intern-name"><strong>{intern.name}</strong><small>{formatHours(hours.approved)} / {formatHours(hours.required)} h approved</small></div></div>
                <div className="sd-intern-progress"><ProgressBar percent={hours.percent} status={status} label={`${intern.name} approved hours`}/><p>{formatHours(hours.remaining)} h remaining, {formatHours(hours.pending)} h pending</p></div>
                <ChevronRight className="sd-intern-chevron" size={16} aria-hidden="true"/>
              </Link></li>;
            })}</ul> : <EmptyState icon={Users} title="No interns yet" description="Registered interns will appear here."/>}
            <Pagination {...progressPage}/>
          </Card>
          <Card className="sd-panel sd-activity-panel">
            <div className="sd-panel-heading"><div><h2>Recent activity</h2><p>Latest workspace updates.</p></div><Link className="sd-review-link" to="/supervisor/notifications">View all <ChevronRight size={15} aria-hidden="true"/></Link></div>
            {activity.length?<ul className="sd-list">{activity.map(n=><li key={n.id}><Link className="sd-activity-row" to={n.link}><span className={`sd-tile ${n.read?'sd-neutral':'sd-info'}`}><Bell size={16}/></span><div><strong>{n.message}</strong><small>{formatDate(n.createdAt)}{!n.read?', Unread':''}</small></div><ChevronRight size={16} aria-hidden="true"/></Link></li>)}</ul>:<EmptyState title="No activity yet" description="Intern submissions and requests will appear here."/>}
          </Card>
      </div>
    </div>
  );
}
