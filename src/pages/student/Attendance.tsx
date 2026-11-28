import { useId, useState } from 'react';
import { CalendarCheck, Clock } from 'lucide-react';
import { PageHeader } from '../../components/Layout';
import { Banner, Button, Card, DataTable, EmptyState, Field, Input, Modal, ProgressRing, SegmentedControl, Select, StatusBadge, Textarea } from '../../components/ui';
import { useAction } from '../../hooks/useAction';
import { useOJTeaStore } from '../../store';
import type { Attendance as AttendanceEntry } from '../../types';
import { formatDate, formatHours, formatTime, localDate } from '../../lib/format';
import { getHours } from '../../lib/hours';
import { calculateHours, validateAttendanceInterval } from '../../lib/validate';

function CorrectionForm({ entry, onClose }: { entry: AttendanceEntry; onClose: () => void }) {
  const formId = useId();
  const [timeIn, setTimeIn] = useState(entry.correction?.proposedTimeIn ?? entry.timeIn);
  const [timeOut, setTimeOut] = useState(entry.correction?.proposedTimeOut ?? entry.timeOut ?? '');
  const [reason, setReason] = useState('');
  const [attempted, setAttempted] = useState(false);
  const attendance = useOJTeaStore(s => s.attendance);
  const request = useAction(useOJTeaStore(s => s.requestCorrection), { successMessage: 'Correction submitted for supervisor review.' });
  const busy = request.status === 'loading';
  const intervalError = validateAttendanceInterval(entry.date, timeIn, timeOut, attendance, entry.internId, entry.id);
  const close = () => { if (!busy) onClose(); };
  return <Modal open onClose={close} sheet title="Request attendance correction" description={`Correct the recorded times for ${formatDate(entry.date)}. Your supervisor must approve the change.`}
    footer={<><Button variant="secondary" disabled={busy} onClick={close}>Cancel</Button><Button type="submit" form={formId} loading={busy}>Submit correction</Button></>}>
    <form id={formId} className="oj-content-stack" noValidate onSubmit={async event => {
      event.preventDefault(); setAttempted(true);
      if (intervalError || !reason.trim() || busy) return;
      const result = await request.run(entry.id, { proposedTimeIn: timeIn, proposedTimeOut: timeOut, reason });
      if (result.ok) onClose();
    }}>
      <Banner title="Original entry">{formatTime(entry.timeIn)} – {formatTime(entry.timeOut)}, {formatHours(entry.hours)} h</Banner>
      <div className="oj-content-grid">
        <Field label="Proposed Time In" required error={attempted && !timeIn ? 'Enter Time In.' : null}><Input type="time" step={1} value={timeIn} disabled={busy} onChange={e => setTimeIn(e.target.value)} /></Field>
        <Field label="Proposed Time Out" required error={attempted && !timeOut ? 'Enter Time Out.' : null}><Input type="time" step={1} value={timeOut} disabled={busy} onChange={e => setTimeOut(e.target.value)} /></Field>
      </div>
      {attempted && intervalError && <Banner tone="error">{intervalError}</Banner>}
      {!intervalError && <p className="secondary-text">Proposed duration: {formatHours(calculateHours(timeIn,timeOut))} hours.</p>}
      <Field label="Reason" required error={attempted && !reason.trim() ? 'Explain why the times need to be corrected.' : null}><Textarea value={reason} disabled={busy} onChange={e => setReason(e.target.value)} placeholder="Explain the missed or incorrect time entry…" /></Field>
      {request.error && <Banner tone="error">{request.error}</Banner>}
    </form>
  </Modal>;
}

function EntryStatus({ entry }: { entry: AttendanceEntry }) {
  return <div className="oj-attendance-status"><StatusBadge status={entry.timeOut === null ? 'timed-in' : entry.status} />
    {entry.rejectReason && <p className="secondary-text break-words">Reason: {entry.rejectReason}</p>}
    {entry.correction && <><div className="oj-action-row"><span className="caption-text">Correction</span><StatusBadge status={entry.correction.status}/></div>
      <p className="secondary-text break-words">{formatTime(entry.correction.proposedTimeIn)} – {formatTime(entry.correction.proposedTimeOut)}</p>
      <p className="secondary-text break-words">{entry.correction.reason}</p>
      {entry.correction.rejectReason && <p className="secondary-text break-words">Correction rejected: {entry.correction.rejectReason}</p>}</>}
  </div>;
}

export default function Attendance() {
  const state = useOJTeaStore();
  const [section,setSection] = useState<'overview'|'history'>('overview');
  const [filter, setFilter] = useState('all');
  const [date, setDate] = useState('');
  const [selected, setSelected] = useState<AttendanceEntry | null>(null);
  const track = useAction((kind: 'in' | 'out', internId: string) => kind === 'in' ? state.timeIn(internId) : state.timeOut(internId), { successMessage: (entry, args) => args[0] === 'in' ? 'Time In recorded.' : entry?.status === 'rejected' ? 'Missed Time Out closed. Request a correction.' : 'Time Out recorded. Awaiting supervisor approval.' });
  const intern = state.interns.find(i => i.id === state.session.userId);
  if (!intern) return <Banner tone="error">Intern account not found. Sign out and sign in again.</Banner>;
  const today = localDate();
  const entries = state.attendance.filter(a => a.internId === intern.id).sort((a,b) => b.date.localeCompare(a.date) || b.timeIn.localeCompare(a.timeIn));
  const open = entries.find(a => a.timeOut === null);
  const busy = track.status === 'loading';
  const notStarted = today < intern.startDate;
  const hours = getHours(intern,state.attendance);
  const filtered = entries.filter(a => (!date || a.date === date) && (filter === 'all' || (filter === 'corrections' ? a.correction !== null : filter === 'open' ? a.timeOut === null : a.timeOut !== null && a.status === filter)));
  return <>
    <PageHeader title="Attendance" description="Record your working hours, track approvals and request corrections." tips={['Only approved hours count toward your required internship hours.','Time Out before starting another session.','Request a correction from a completed attendance entry.']}/>
    <div className="oj-content-stack">
      <div className="oj-review-toolbar"><SegmentedControl<'overview'|'history'> label="Attendance section" options={[{label:'Time tracking',value:'overview'},{label:`History (${entries.length})`,value:'history'}]} value={section} onChange={setSection}/>{open&&<span className="secondary-text">Session in progress</span>}</div>
      {section==='overview' ? <div className="oj-content-grid oj-attendance-overview">
        <Card className="oj-content-stack oj-time-card"><div className="oj-dash-heading"><h2>Time tracking</h2><CalendarCheck size={20} aria-hidden="true"/></div><p className="secondary-text">{formatDate(today)}</p>
          {open ? <Banner tone={open.date === today ? 'success' : 'warning'} title={open.date === today ? `Timed in at ${formatTime(open.timeIn)}` : 'Missed Time Out'}>{open.date === today ? 'Time Out when your work ends.' : `Close your session from ${formatDate(open.date)}, then request a correction.`}</Banner> : <Banner title="Not timed in">Start a new attendance session when you begin work.</Banner>}
          <Button loading={busy} disabled={!open && notStarted} disabledReason={!open && notStarted ? `Internship starts ${formatDate(intern.startDate)}.` : undefined} onClick={() => void track.run(open ? 'out' : 'in', intern.id)}><Clock size={17}/>{open ? 'Time Out' : 'Time In'}</Button>
          {track.error && <Banner tone="error">{track.error}</Banner>}
        </Card>
        <Card className="oj-content-stack"><h2>Internship hours</h2><ProgressRing approved={hours.approved} recorded={hours.recorded} required={hours.required}/><p className="secondary-text">{formatHours(hours.pending)} h pending approval. Rejected entries do not count toward your recorded hours.</p></Card>
      </div> : <Card className="oj-content-stack oj-attendance-workspace"><div className="oj-dash-heading"><h2>Attendance history</h2><span className="secondary-text">{filtered.length} of {entries.length} entries</span></div>
        <div className="oj-attendance-filters"><Field label="Status"><Select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All entries</option><option value="open">Timed in</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="corrections">With correction requests</option></Select></Field><Field label="Date"><Input type="date" value={date} max={today} onChange={e => setDate(e.target.value)}/></Field><Button variant="plain" disabled={filter==='all'&&!date} onClick={() => { setFilter('all'); setDate(''); }}>Clear filters</Button></div>
        <DataTable pageSize={4} resetKey={`${filter}:${date}`} caption="Your attendance history" rows={filtered} rowKey={a => a.id} columns={[
          {key:'date',header:'Date',render:a => formatDate(a.date)},
          {key:'in',header:'Time In',render:a => formatTime(a.timeIn)},
          {key:'out',header:'Time Out',render:a => formatTime(a.timeOut)},
          {key:'hours',header:'Hours',render:a => a.timeOut === null ? '—' : `${formatHours(a.hours)} h`},
          {key:'status',header:'Status',render:a => <EntryStatus entry={a}/>},
          {key:'action',header:'Action',render:a => a.timeOut === null ? <span className="caption-text">Time Out first</span> : a.correction?.status === 'pending' ? <span className="caption-text">Awaiting correction review</span> : <Button variant="secondary" compact onClick={() => setSelected(a)}>Request correction</Button>},
        ]} empty={<EmptyState icon={CalendarCheck} title={entries.length ? 'No matching attendance' : 'No attendance yet'} description={entries.length ? 'Change your filters to see more entries.' : 'Use Time In to start your first attendance session.'}/>}/>
      </Card>}
    </div>
    {selected && <CorrectionForm key={selected.id} entry={selected} onClose={() => setSelected(null)}/>}
  </>;
}
