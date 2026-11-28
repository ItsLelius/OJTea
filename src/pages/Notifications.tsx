import { Pagination, usePagination } from '../components/Pagination';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { PageHeader } from '../components/Layout';
import { Button, Card, EmptyState, SegmentedControl } from '../components/ui';
import { useMyNotifications } from '../components/NotificationPanel';
import { ActionError } from '../components/Workflow';
import { useOJTeaStore } from '../store';
import { useAction } from '../hooks/useAction';
import { NotificationGroups, NotificationRow } from '../components/NotificationList';
import type { Notification } from '../types';
export default function Notifications(){const items=useMyNotifications();const navigate=useNavigate();const [filter,setFilter]=useState<'all'|'unread'>('all');const mark=useAction(useOJTeaStore(s=>s.markNotificationRead));const markAll=useAction(useOJTeaStore(s=>s.markAllNotificationsRead),{successMessage:'All notifications marked as read.'});const busy=mark.status==='loading'||markAll.status==='loading';async function visit(n:Notification){if(!n.read&&!(await mark.run(n.id)).ok)return;navigate(n.link);}const unread=items.filter(n=>!n.read).length;const rows=items.filter(n=>filter==='all'||!n.read);const pagination=usePagination(rows,filter,6);return <><PageHeader title="Notifications" description="Stay up to date with attendance, tasks, reviews and other workspace activity." action={<Button variant="secondary" disabled={!unread||busy} loading={markAll.status==='loading'} onClick={()=>void markAll.run()}><CheckCheck size={17}/> Mark all read</Button>}/><Card className="oj-content-stack oj-notifications-page"><div className="oj-notification-toolbar"><SegmentedControl label="Notification filter" options={[{label:`All (${items.length})`,value:'all'},{label:`Unread (${unread})`,value:'unread'}] as const} value={filter} onChange={setFilter}/><span className="secondary-text">{rows.length} {rows.length===1?'notification':'notifications'}</span></div>{rows.length?<NotificationGroups items={pagination.items} render={n=><div className="oj-notification-full"><NotificationRow item={n} disabled={busy} onVisit={()=>void visit(n)}/>{!n.read&&<Button variant="plain" compact disabled={busy} onClick={()=>void mark.run(n.id)}>Mark read</Button>}</div>}/>:<EmptyState icon={Bell} title={filter==='unread'?'No unread notifications':'No notifications yet'} description="New updates will appear here."/>}<Pagination {...pagination}/><ActionError error={mark.error??markAll.error}/></Card></>;}
