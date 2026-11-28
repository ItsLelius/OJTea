import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useOJTeaStore } from '../store';
import { displayCopy } from '../lib/displayCopy';
import { NotificationGroups, NotificationRow } from './NotificationList';
import { useAction } from '../hooks/useAction';
import { Button, EmptyState, SegmentedControl, Banner } from './ui';
import type { Notification } from '../types';

export function useMyNotifications() {
  const session = useOJTeaStore(s => s.session);
  const notifications = useOJTeaStore(s => s.notifications);
  return useMemo(() => notifications.filter(n => n.recipientRole === session.role && (n.recipientId === session.userId || (session.role === 'supervisor' && n.recipientId === 'all-supervisors'))).sort((a,b) => b.createdAt.localeCompare(a.createdAt)), [notifications, session.role, session.userId]);
}
export default function NotificationPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const items = useMyNotifications(); const session = useOJTeaStore(s => s.session); const navigate = useNavigate(); const ref = useRef<HTMLElement>(null);
  const [filter,setFilter] = useState<'all'|'unread'>('all');
  const unread = items.filter(n=>!n.read).length;
  const rows = items.filter(n=>filter==='all'||!n.read);
  const mark = useAction(useOJTeaStore(s => s.markNotificationRead));
  const markAll = useAction(useOJTeaStore(s => s.markAllNotificationsRead), { successMessage: 'All notifications marked as read.' });
  useEffect(() => { if (!open) return; const listener = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); }; document.addEventListener('keydown', listener); return () => document.removeEventListener('keydown', listener); }, [open, onClose]);
  useEffect(() => { if (open) ref.current?.focus(); }, [open]);
  async function visit(n: Notification) { if (!n.read) { const result = await mark.run(n.id); if (!result.ok) return; } onClose(); navigate(n.link); }
  useEffect(() => {
    if (!open) return;
    const listener = (event: PointerEvent) => {
      if (event.target instanceof Node && !ref.current?.parentElement?.contains(event.target)) onClose();
    };
    document.addEventListener('pointerdown', listener);
    return () => document.removeEventListener('pointerdown', listener);
  }, [open, onClose]);
  if (!open) return null;
  return <section ref={ref} tabIndex={-1} className="notification-panel oj-notifications oj-notifications-refined" id="oj-notification-panel" aria-label="Notifications">
    <header className="oj-panel-head"><div><h2>Notifications</h2><p>{unread} unread</p></div><button type="button" className="oj-icon-button" aria-label="Close notifications" onClick={onClose}><X size={19}/></button></header>
    <div className="oj-panel-actions"><SegmentedControl label="Notification filter" options={[{label:'All',value:'all'},{label:`Unread (${unread})`,value:'unread'}] as const} value={filter} onChange={setFilter}/><Button variant="plain" compact disabled={!unread||markAll.status==='loading'||mark.status==='loading'} onClick={()=>void markAll.run()}><CheckCheck size={16}/> Mark all read</Button></div>
    <div className="oj-notification-list">{rows.length?<NotificationGroups items={rows} render={n=><NotificationRow item={n} disabled={mark.status==='loading'||markAll.status==='loading'} onVisit={()=>void visit(n)}/>}/>:<EmptyState icon={Bell} title={filter==='unread'?'All caught up':'No notifications yet'} description="New updates will appear here."/>}</div>
    {(mark.error||markAll.error)&&<Banner tone="error">{displayCopy(mark.error??markAll.error??'')}</Banner>}
    <div className="oj-panel-footer"><Button variant="plain" onClick={()=>{onClose();navigate(`/${session.role}/notifications`);}}>View all notifications</Button></div>
  </section>;
}
