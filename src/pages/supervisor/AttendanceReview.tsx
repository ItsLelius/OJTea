import { ProfileAvatar } from '../../components/ProfileAvatar';
import { useId, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarCheck } from 'lucide-react';
import { PageHeader } from '../../components/Layout';
import { Banner, Button, Card, DataTable, EmptyState, Field, Modal, SegmentedControl, Select, StatusBadge, Textarea } from '../../components/ui';
import { useAction } from '../../hooks/useAction';
import { useOJTeaStore } from '../../store';
import type { Attendance } from '../../types';
import { formatDate, formatHours, formatTime } from '../../lib/format';
import { calculateHours } from '../../lib/validate';

type View = 'attendance' | 'corrections';
type Review = { entry: Attendance; view: View; decision: 'approve' | 'reject' };


function ReviewDialog({ review, onClose }: { review: Review; onClose: () => void }) {
  const { entry, view, decision } = review;
  const formId = useId();
  const [reason,setReason] = useState('');
  const [attempted,setAttempted] = useState(false);
  const attendanceReview = useOJTeaStore(s => s.reviewAttendance);
  const correctionReview = useOJTeaStore(s => s.reviewCorrection);
  const action = useAction(view === 'attendance' ? attendanceReview : correctionReview, {successMessage: `${view === 'attendance' ? 'Attendance' : 'Correction'} ${decision === 'approve' ? 'approved' : 'rejected'}.`});
  const busy = action.status === 'loading';
  const name = useOJTeaStore(s => s.interns.find(i => i.id === entry.internId)?.name ?? 'Intern');
  const rejecting = decision === 'reject';
  const label = view === 'attendance' ? 'attendance' : 'correction';
  const close = () => { if (!busy) onClose(); };
  return <Modal open onClose={close} title={`${rejecting ? 'Reject' : 'Approve'} ${label}?`} description={`${name}, ${formatDate(entry.date)}`}
    footer={<><Button variant="secondary" disabled={busy} onClick={close}>Cancel</Button><Button type="submit" form={formId} loading={busy} variant={rejecting ? 'destructive' : 'primary'}>{rejecting ? 'Reject' : 'Approve'} {label}</Button></>}>
    <form id={formId} className="oj-content-stack" noValidate onSubmit={async e => {
      e.preventDefault(); setAttempted(true);
      if (busy || (rejecting && !reason.trim())) return;
      const result = await action.run(entry.id,decision,rejecting ? reason : undefined);
      if (result.ok) onClose();
    }}>
      <p>Recorded: {formatTime(entry.timeIn)} – {formatTime(entry.timeOut)}, {formatHours(entry.hours)} h</p>
      {view === 'corrections' && entry.correction && <Banner title="Proposed times">{formatTime(entry.correction.proposedTimeIn)} – {formatTime(entry.correction.proposedTimeOut)}, {formatHours(calculateHours(entry.correction.proposedTimeIn,entry.correction.proposedTimeOut))} h<br/>{entry.correction.reason}</Banner>}
      {rejecting ? <Field label="Rejection reason" required error={attempted && !reason.trim() ? 'Enter a reason before rejecting.' : null}><Textarea value={reason} disabled={busy} onChange={e => setReason(e.target.value)} placeholder="Explain what needs to be corrected…"/></Field> : <Banner tone="info">{view === 'corrections' ? 'The proposed times will replace the recorded times, the hours will be recalculated, and the entry will become approved.' : 'The recorded hours will count toward the intern’s required internship hours.'}</Banner>}
      {action.error && <Banner tone="error">{action.error}</Banner>}
    </form>
  </Modal>;
}

export default function AttendanceReview() {
  const state = useOJTeaStore();
  const [params,setParams] = useSearchParams();
  const view: View = params.get('view') === 'corrections' ? 'corrections' : 'attendance';
  const setView = (value: View) => setParams(value === 'corrections' ? { view: value } : {});
  const [internId,setInternId] = useState('all');
  const [status,setStatus] = useState('pending');
  const [review,setReview] = useState<Review | null>(null);
  const attendanceQueue = state.attendance.filter(a => a.timeOut !== null && a.status === 'pending' && a.correction?.status !== 'pending');
  const correctionQueue = state.attendance.filter(a => a.correction?.status === 'pending');
  const views = [{label:`Attendance (${attendanceQueue.length})`,value:'attendance'},{label:`Corrections (${correctionQueue.length})`,value:'corrections'}] as const;
  const rows = state.attendance.filter(a => (internId === 'all' || a.internId === internId) && (view === 'attendance' ? (status === 'all' || (status === 'pending' ? a.timeOut !== null && a.status === 'pending' && a.correction?.status !== 'pending' : status === 'open' ? a.timeOut === null : a.timeOut !== null && a.status === status)) : a.correction !== null && (status === 'all' || a.correction.status === status))).sort((a,b) => b.date.localeCompare(a.date) || b.timeIn.localeCompare(a.timeIn));
  const actions = (a: Attendance) => {
    const reviewable = view === 'corrections' ? a.correction?.status === 'pending' : a.timeOut !== null && a.status === 'pending' && a.correction?.status !== 'pending';
    return reviewable ? <div className="oj-row-actions"><Button compact onClick={() => setReview({entry:a,view,decision:'approve'})}>Approve</Button><Button compact variant="secondary" className="oj-reject-action" onClick={() => setReview({entry:a,view,decision:'reject'})}>Reject</Button></div> : <span className="caption-text">{a.timeOut === null ? 'Session still open' : view === 'attendance' && a.correction?.status === 'pending' ? 'Review correction first' : 'Reviewed'}</span>;
  };
  return <><PageHeader title="Attendance review" description="Approve completed attendance and resolve correction requests." tips={['Open sessions cannot be approved.','Review a pending correction before reviewing its attendance.','A rejection must include a reason.']}/>
    <div className="oj-content-stack">
      <Card className="oj-content-stack oj-attendance-workspace"><div className="oj-review-toolbar"><SegmentedControl<View> label="Review type and pending counts" options={views} value={view} onChange={value => {setView(value);setStatus('pending');setInternId('all');}}/><span className="secondary-text">{attendanceQueue.length + correctionQueue.length} awaiting review</span></div>
        <div className="oj-attendance-filters"><Field label="Intern"><Select searchable searchPlaceholder="Search interns…" value={internId} onChange={e => setInternId(e.target.value)}><option value="all">All interns</option>{state.interns.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</Select></Field><Field label="Status"><Select value={status} onChange={e => setStatus(e.target.value)}><option value="pending">Pending review</option><option value="all">All</option><option value="approved">Approved</option><option value="rejected">Rejected</option>{view === 'attendance' && <option value="open">Open sessions</option>}</Select></Field><Button variant="plain" disabled={internId==='all'&&status==='pending'} onClick={() => {setInternId('all');setStatus('pending');}}>Reset filters</Button></div>
        <div className="oj-dash-heading"><h2>{view === 'attendance' ? 'Attendance entries' : 'Correction requests'}</h2><span className="secondary-text">{rows.length} {rows.length===1?'entry':'entries'}</span></div>
        <DataTable pageSize={5} resetKey={`${view}:${internId}:${status}`} caption={view === 'attendance' ? 'Attendance reviews' : 'Correction reviews'} rows={rows} rowKey={a => a.id} columns={[
          {key:'intern',header:'Intern / Date',render:a => <div className="oj-profile-inline"><ProfileAvatar id={a.internId} name={state.interns.find(i=>i.id===a.internId)?.name??'Intern'}/><div><strong>{state.interns.find(i => i.id === a.internId)?.name ?? 'Unknown intern'}</strong><p className="secondary-text">{formatDate(a.date)}</p></div></div>},
          {key:'times',header:'Recorded times',render:a => <div>{formatTime(a.timeIn)} – {formatTime(a.timeOut)}<p className="secondary-text">{a.timeOut === null ? 'Open' : `${formatHours(a.hours)} h`}</p></div>},
          ...(view === 'corrections' ? [{key:'proposed',header:'Proposed times / reason',render:(a: Attendance) => a.correction ? <div className="oj-attendance-status"><span>{formatTime(a.correction.proposedTimeIn)} – {formatTime(a.correction.proposedTimeOut)}</span><span className="secondary-text">{formatHours(calculateHours(a.correction.proposedTimeIn,a.correction.proposedTimeOut))} h</span><p className="secondary-text break-words">{a.correction.reason}</p></div> : '—'}] : []),
          {key:'status',header:'Status',render:a => <div className="oj-attendance-status"><StatusBadge status={view === 'corrections' ? a.correction?.status ?? 'pending' : a.timeOut === null ? 'timed-in' : a.status}/>{view === 'attendance' && a.correction?.status === 'pending' && <p className="caption-text">Correction pending</p>}{(view === 'corrections' ? a.correction?.rejectReason : a.rejectReason) && <p className="secondary-text break-words">{view === 'corrections' ? a.correction?.rejectReason : a.rejectReason}</p>}</div>},
          {key:'actions',header:'Actions',render:actions},
        ]} empty={<EmptyState icon={CalendarCheck} title="No matching entries" description={status === 'pending' ? 'Nothing is waiting for review under these filters.' : 'Choose another status or intern.'}/>}/>
      </Card>
    </div>
    {review && <ReviewDialog key={`${review.entry.id}-${review.view}-${review.decision}`} review={review} onClose={() => setReview(null)}/>}
  </>;
}
