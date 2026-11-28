import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { ArrowLeft, Bell, BookOpen, CalendarCheck, ChevronDown, ClipboardCheck, FileText, HelpCircle, LayoutDashboard, ListTodo, LogOut, Menu, MoreHorizontal, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Role } from '../types';
import { useOJTeaStore } from '../store';
import { useAction } from '../hooks/useAction';
import { ProfileAvatar } from './ProfileAvatar';
import { Button, Dropdown, HelpButton, Modal, Wordmark } from './ui';
import NotificationPanel, { useMyNotifications } from './NotificationPanel';

type NavItem = { label: string; path: string; icon: LucideIcon };
const shared: NavItem[] = [{label:'Dashboard',path:'dashboard',icon:LayoutDashboard},{label:'Attendance',path:'attendance',icon:CalendarCheck},{label:'Journals',path:'journals',icon:BookOpen},{label:'Tasks',path:'tasks',icon:ListTodo},{label:'Requirements',path:'requirements',icon:ClipboardCheck},{label:'Evaluation',path:'evaluation',icon:ClipboardCheck},{label:'Records',path:'records',icon:FileText},{label:'Notifications',path:'notifications',icon:Bell}];
const navItems = (role: Role): NavItem[] => role === 'supervisor' ? [shared[0], { label:'Interns',path:'interns',icon:Users }, ...shared.slice(1)] : shared;
export function SkipLink() { return <a className="skip-link" href="#main-content">Skip to main content</a>; }
function NavItemLink({ item, role, onClick }: { item: NavItem; role: Role; onClick?: () => void }) {
  const Icon = item.icon;
  return <NavLink to={`/${role}/${item.path}`} className={({isActive}) => `oj-nav-link${isActive ? ' is-active' : ''}`} onClick={onClick}><Icon size={19} strokeWidth={1.75}/><span>{item.label}</span></NavLink>;
}
export function Sidebar({ role }: { role: Role }) {
  const user = useOJTeaStore(s => (role === 'student' ? s.interns : s.supervisors).find(u => u.id === s.session.userId));
  const company = user?.company ?? 'OJTea';
  return <aside className="app-sidebar oj-sidebar"><div className="oj-sidebar-identity"><Link to={`/${role}/dashboard`} className="oj-brand-link"><Wordmark/></Link><span className="oj-workspace-name">{company}</span></div><nav aria-label="Main navigation" className="oj-sidebar-nav"><span className="oj-nav-heading">Workspace</span>{navItems(role).filter(item=>!['records','notifications'].includes(item.path)).map(item => <NavItemLink key={item.path} item={item} role={role}/>)}<span className="oj-nav-heading oj-nav-secondary">Updates and records</span>{navItems(role).filter(item=>['records','notifications'].includes(item.path)).map(item => <NavItemLink key={item.path} item={item} role={role}/>)}</nav><div className="oj-sidebar-bottom"><div className="oj-sidebar-person"><ProfileAvatar id={user?.id} name={user?.name ?? 'Account'} className="oj-avatar"/><div><strong>{user?.name ?? 'Account'}</strong><small>{role === 'student' ? 'Intern' : 'Supervisor'}</small></div></div><HelpButton title="Using OJTea" tips={['Use the workspace navigation to find each feature.','Use the account menu for help or to sign out.']}/></div></aside>;
}
export function BottomNav({ role }: { role: Role }) {
  const [open,setOpen] = useState(false); const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname, location.search]);
  const moreItems = role === 'student' ? shared.slice(4) : navItems(role);
  return <>{role === 'student' ? <nav className="bottom-nav material oj-bottom-nav" aria-label="Mobile navigation">{shared.slice(0,4).map(item => <NavItemLink key={item.path} item={item} role={role}/>)}<button className="oj-nav-link" type="button" onClick={() => setOpen(true)} aria-expanded={open}><MoreHorizontal size={21}/><span>More</span></button></nav> : <button type="button" className="oj-mobile-menu oj-icon-button" aria-label="Open navigation" onClick={() => setOpen(true)}><Menu size={23}/></button>}<Modal open={open} onClose={() => setOpen(false)} title={role === 'student' ? 'More' : 'Workspace'} sheet><nav aria-label="Additional navigation" className="oj-sheet-nav">{moreItems.map(item => <NavItemLink key={item.path} item={item} role={role} onClick={() => setOpen(false)}/>)}</nav></Modal></>;
}
export function TopBar({ role }: { role: Role }) {
  const user = useOJTeaStore(s => (role === 'student' ? s.interns : s.supervisors).find(u => u.id === s.session.userId));
  const navigate = useNavigate(); const location = useLocation();
  const [panel,setPanel] = useState(false); const [help,setHelp] = useState(false);
  const bell = useRef<HTMLButtonElement>(null); const unread = useMyNotifications().filter(n => !n.read).length;
  const closePanel = useCallback(() => { setPanel(false); bell.current?.focus(); }, []);
  useEffect(() => setPanel(false), [location.pathname,location.search]);
  const signOut = useAction(useOJTeaStore(s => s.signOut),{successMessage:'Signed out.'});
  return <header className="app-header material oj-topbar"><div className="oj-topbar-left"><span className="oj-mobile-brand"><Wordmark/></span><span className="oj-topbar-workspace">{role === 'student' ? 'Intern workspace' : 'Supervisor workspace'}</span></div><div className="oj-topbar-actions"><div className="oj-bell-wrap"><button ref={bell} type="button" className="oj-icon-button oj-bell" aria-label={`Notifications, ${unread} unread`} aria-expanded={panel} aria-controls={panel ? 'oj-notification-panel' : undefined} onClick={() => setPanel(v=>!v)}><Bell size={20}/>{unread > 0 && <span className="oj-unread-count">{unread > 99 ? '99+' : unread}</span>}</button><NotificationPanel open={panel} onClose={closePanel}/></div><Dropdown label="Account menu" trigger={<><ProfileAvatar id={user?.id} name={user?.name ?? 'Account'} className="oj-avatar"/><span className="oj-account-text"><strong>{user?.name ?? 'Account'}</strong><small>{user?.email ?? (role === 'student' ? 'Intern' : 'Supervisor')}</small></span><ChevronDown size={16}/></>} items={[{label:'Help',icon:HelpCircle,onSelect:()=>setHelp(true)},{label:'Sign out',icon:LogOut,danger:true,disabled:signOut.status === 'loading',onSelect:async()=>{ const result=await signOut.run(); if(result.ok) navigate('/signin',{replace:true}); }}]}/></div><Modal open={help} onClose={()=>setHelp(false)} title="Using OJTea"><ul className="oj-help-list"><li>Use the workspace navigation to find each feature.</li><li>Use the notification bell to see recent updates.</li></ul></Modal></header>;
}
export function PageHeader({ title, description, breadcrumb, back, tips, action }: { title: string; description?: string; breadcrumb?: string; back?: string | boolean; tips?: string[]; action?: ReactNode }) {
  const navigate=useNavigate();
  useEffect(()=>{document.title=`${title} | OJTea`;},[title]);
  return <header className="oj-page-header">{(back || breadcrumb) && <div className="oj-page-meta">{back && <Button variant="plain" compact onClick={()=>typeof back === 'string' ? navigate(back) : navigate(-1)}><ArrowLeft size={16}/> Back</Button>}{breadcrumb && <span>{breadcrumb}</span>}</div>}<div className="oj-page-title-row"><div><h1>{title}</h1>{description && <p>{description}</p>}</div><div className="oj-page-actions">{tips && <HelpButton title={`Help with ${title}`} tips={tips}/>} {action}</div></div></header>;
}
export function AppShell({ children, role }: { children?: ReactNode; role?: Role }) {
  const sessionRole=useOJTeaStore(s=>s.session.role); const activeRole=role??sessionRole??'student';
  const location=useLocation(); const navigation=useNavigationType(); const main=useRef<HTMLElement>(null);
  const pageKey=location.pathname; const previous=useRef(pageKey);
  useEffect(()=>{if(previous.current===pageKey)return;previous.current=pageKey;if(navigation!=='POP')window.scrollTo({top:0,behavior:'instant'});main.current?.focus({preventScroll:true});},[pageKey,navigation]);
  return <div className={`oj-shell oj-shell-${activeRole}`}><SkipLink/><Sidebar role={activeRole}/><div className="oj-shell-main"><TopBar role={activeRole}/><main ref={main} id="main-content" tabIndex={-1} className="oj-main page-container"><div key={pageKey} className="oj-route-content">{children??<Outlet/>}</div></main></div><BottomNav role={activeRole}/></div>;
}
