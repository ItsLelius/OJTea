import { Bell, CalendarCheck, BookOpen, ClipboardCheck, FileText, ListTodo, Star, Users, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Notification } from '../types';
import { formatDate, localDate } from '../lib/format';

export function notificationTime(value: string) {
  const date = new Date(value);
  const elapsed = Math.max(0, Date.now() - date.getTime());
  if (!Number.isFinite(elapsed)) return formatDate(value);
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return formatDate(value);
}
function appearance(n: Notification) {
  const text = n.message.toLowerCase();
  const icon = n.link.includes('/attendance') ? CalendarCheck : n.link.includes('/journals') ? BookOpen : n.link.includes('/requirements') ? ClipboardCheck : n.link.includes('/records') ? FileText : n.link.includes('/tasks') ? ListTodo : n.link.includes('/evaluation') ? Star : n.link.includes('/interns') ? Users : Bell;
  const tone = /reject|declin|overdue/.test(text) ? 'danger' : /return|correction|pending/.test(text) ? 'warning' : /approv|finaliz|issu|reviewed/.test(text) ? 'success' : 'info';
  return { icon, tone };
}
export function NotificationRow({ item, disabled, onVisit }: { item: Notification; disabled?: boolean; onVisit: () => void }) {
  const { icon: Icon, tone } = appearance(item);
  return <button className="oj-notification-item oj-notification-polished" data-unread={!item.read} type="button" disabled={disabled} onClick={onVisit}>
    <span className={`oj-notification-tile oj-tone-${tone}`}><Icon size={18} aria-hidden="true"/></span>
    <span className="oj-notification-copy"><strong>{item.message}</strong><small>{notificationTime(item.createdAt)}{!item.read&&<><span aria-hidden="true">, </span><span className="oj-unread-label">Unread</span></>}</small></span>
    {!item.read&&<span className="oj-notification-dot" data-unread="true" aria-hidden="true"/>}<ChevronRight className="oj-notification-chevron" size={15} aria-hidden="true"/>
  </button>;
}
export function NotificationGroups({ items, render }: { items: Notification[]; render: (item: Notification) => ReactNode }) {
  const today = localDate();
  const groups = [{ label:'Today', rows:items.filter(n=>{const d=new Date(n.createdAt);return Number.isFinite(d.getTime())&&localDate(d)===today;}) }, { label:'Earlier', rows:items.filter(n=>{const d=new Date(n.createdAt);return !Number.isFinite(d.getTime())||localDate(d)!==today;}) }];
  return <>{groups.filter(g=>g.rows.length>0).map(g=><section className="oj-notification-group" key={g.label} aria-label={g.label}><h3>{g.label}</h3><ul>{g.rows.map(n=><li key={n.id}>{render(n)}</li>)}</ul></section>)}</>;
}
