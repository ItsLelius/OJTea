import { Pagination, usePagination } from '../../components/Pagination';
import { useState } from 'react';
import { Lock, Plus } from 'lucide-react';
import { PageHeader } from '../../components/Layout';
import { Button, Card, EmptyState, Field, Input, Modal, StatusBadge, Textarea } from '../../components/ui';
import { ActionError, useIntern } from '../../components/Workflow';
import { useOJTeaStore } from '../../store';
import { useAction } from '../../hooks/useAction';
import { formatDate, localDate } from '../../lib/format';
import { validateDate } from '../../lib/validate';
import type { Journal } from '../../types';

export default function Journals(){
  const intern=useIntern(); const journals=useOJTeaStore(s=>s.journals); const [open,setOpen]=useState(false); const [editing,setEditing]=useState<string|undefined>(); const [date,setDate]=useState(localDate()); const [activities,setActivities]=useState(''); const [lessons,setLessons]=useState(''); const [attempt,setAttempt]=useState(false);
  const save=useAction(useOJTeaStore(s=>s.saveJournal),{successMessage:'Journal saved. Your supervisor will review it.'});
  const own=journals.filter(j=>j.internId===intern?.id).sort((a,b)=>b.date.localeCompare(a.date));
  const pagination=usePagination(own,intern?.id??'',3);
  const dateError=validateDate(date,'past-or-today')??(own.some(j=>j.date===date&&j.id!==editing)?'A journal already exists for this date.':null);
  function start(j?:Journal){setEditing(j?.id);setDate(j?.date??localDate());setActivities(j?.activities??'');setLessons(j?.lessons??'');setAttempt(false);setOpen(true);}
  async function submit(){setAttempt(true);if(!intern||dateError||!activities.trim()||!lessons.trim())return;const result=await save.run({id:editing,internId:intern.id,date,activities,lessons});if(result.ok)setOpen(false);}
  if(!intern)return null;
  return <><PageHeader title="Journals" description="Record your daily activities and lessons learned." action={<Button onClick={()=>start()}><Plus size={17}/> New journal</Button>}/><div className="oj-content-stack">{own.length?pagination.items.map(j=><Card key={j.id} className="oj-content-stack"><div className="oj-dash-heading"><h2>{formatDate(j.date)}</h2><StatusBadge status={j.status}/></div><div><h3>Activities</h3><p className="oj-task-copy">{j.activities}</p></div><div><h3>Lessons learned</h3><p className="oj-task-copy">{j.lessons}</p></div>{j.status==='reviewed'?<><div className="oj-task-comment"><strong>Supervisor feedback</strong><p className="oj-task-copy">{j.feedback||'Reviewed without additional feedback.'}</p></div><p className="secondary-text flex items-center gap-2"><Lock size={16}/> Reviewed journals are locked and cannot be edited.</p></>:<Button variant="secondary" onClick={()=>start(j)}>Edit journal</Button>}</Card>):<Card><EmptyState title="No journals yet" description="Create your first daily journal." action={<Button onClick={()=>start()}>New journal</Button>}/></Card>}<Pagination {...pagination}/></div><Modal open={open} onClose={()=>{if(save.status!=='loading')setOpen(false);}} title={editing?'Edit journal':'New journal'} footer={<><Button variant="secondary" disabled={save.status==='loading'} onClick={()=>setOpen(false)}>Cancel</Button><Button loading={save.status==='loading'} onClick={()=>void submit()}>Submit journal</Button></>}><div className="oj-content-stack"><Field label="Journal date" required error={attempt?dateError:null}><Input type="date" max={localDate()} value={date} onChange={e=>setDate(e.target.value)}/></Field><Field label="Activities" required error={attempt&&!activities.trim()?'Describe your activities.':null}><Textarea value={activities} onChange={e=>setActivities(e.target.value)}/></Field><Field label="Lessons learned" required error={attempt&&!lessons.trim()?'Describe what you learned.':null}><Textarea value={lessons} onChange={e=>setLessons(e.target.value)}/></Field><ActionError error={save.error}/></div></Modal></>;
}
