import { Pagination, usePagination } from './Pagination';
import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes, HTMLAttributes, ReactNode, ReactElement, KeyboardEvent } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Clock, XCircle, Undo2, Send, Circle, CheckCheck, BadgeCheck, HelpCircle, Info, Inbox, Loader2, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Rating } from '../types';
import { formatHours } from '../lib/format';
export { ToastProvider, useToast } from './toast';

const cx = (...values: (string | undefined | false)[]) => values.filter(Boolean).join(' ');
const brandLogo = import.meta.glob<string>('../assets/OJTea-Logo.png', {
  eager: true,
  query: '?url',
  import: 'default',
})['../assets/OJTea-Logo.png'];

export function Wordmark({ className }: { className?: string }) {
  return <span className={cx('oj-wordmark', className)}>{brandLogo && <img className="oj-brand-image" src={brandLogo} alt="" width={28} height={28} decoding="async" />}<span>OJTea</span></span>;
}
export function Spinner({ size = 18 }: { size?: number }) { return <Loader2 className="oj-spinner" size={size} aria-hidden="true" />; }
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary' | 'secondary' | 'plain' | 'destructive'; loading?: boolean; disabledReason?: string; compact?: boolean }
export function Button({ variant = 'primary', loading = false, disabledReason, compact, className, children, disabled, type = 'button', ...props }: ButtonProps) {
  const hintId = useId();
  return <span className="oj-button-wrap"><button {...props} type={type} className={cx('oj-button', `oj-button-${variant}`, compact && 'oj-button-compact', className)} disabled={disabled || loading} aria-busy={loading || undefined} aria-describedby={disabledReason && disabled ? hintId : props['aria-describedby']}><span className={cx('oj-button-content', loading && 'oj-button-hidden')}>{children}</span>{loading && <span className="oj-button-spinner"><Spinner /><span className="sr-only">Loading</span></span>}</button>{disabled && disabledReason && <span id={hintId} className="oj-hint">{disabledReason}</span>}</span>;
}
export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className={cx('oj-control', className)} />; }
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea rows={4} {...props} className={cx('oj-control oj-textarea', className)} />; }
export { default as Select } from './SelectControl';
type FieldControl = { id?: string; required?: boolean; 'aria-invalid'?: boolean; 'aria-describedby'?: string };
export function Field({ label, hint, error, required, children, id }: { label: string; hint?: string; error?: string | null; required?: boolean; children: ReactElement<FieldControl>; id?: string }) {
  const generated = useId(); const controlId = id ?? children.props.id ?? generated;
  const description = [hint ? `${controlId}-hint` : '', error ? `${controlId}-error` : '', children.props['aria-describedby']].filter(Boolean).join(' ') || undefined;
  return <div className="oj-field"><label htmlFor={controlId}>{label}{required && <><span aria-hidden="true" className="oj-required"> *</span><span className="sr-only"> (required)</span></>}</label>{isValidElement(children) && cloneElement(children, { id: controlId, required: required ?? children.props.required, 'aria-invalid': Boolean(error) || undefined, 'aria-describedby': description })}{hint && <p className="oj-hint" id={`${controlId}-hint`}>{hint}</p>}{error && <p className="oj-field-error" id={`${controlId}-error`} role="alert"><AlertCircle size={15} aria-hidden="true" />{error}</p>}</div>;
}
export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) { return <div {...props} className={cx('oj-card', className)}>{children}</div>; }
const statuses: Record<string, { label: string; tone: string; icon: LucideIcon }> = {
  pending: { label: 'Pending', tone: 'warning', icon: Clock }, 'not-yet-reviewed': { label: 'Not yet reviewed', tone: 'warning', icon: Clock }, submitted: { label: 'Submitted', tone: 'info', icon: Send }, requested: { label: 'Requested', tone: 'info', icon: Clock }, approved: { label: 'Approved', tone: 'success', icon: CheckCircle2 }, reviewed: { label: 'Reviewed', tone: 'success', icon: CheckCheck }, issued: { label: 'Issued', tone: 'success', icon: BadgeCheck }, rejected: { label: 'Rejected', tone: 'danger', icon: XCircle }, declined: { label: 'Declined', tone: 'danger', icon: XCircle }, returned: { label: 'Returned', tone: 'warning', icon: Undo2 }, 'not-submitted': { label: 'Not submitted', tone: 'neutral', icon: Circle }, 'not-started': { label: 'Not started', tone: 'neutral', icon: Circle }, overdue: { label: 'Overdue', tone: 'danger', icon: AlertTriangle }, 'at-risk': { label: 'At risk', tone: 'danger', icon: AlertTriangle }, active: { label: 'Active', tone: 'success', icon: CheckCircle2 }, completed: { label: 'Completed', tone: 'success', icon: CheckCircle2 }, draft: { label: 'Draft', tone: 'neutral', icon: Circle }, finalized: { label: 'Finalized', tone: 'success', icon: CheckCircle2 }, behind: { label: 'Behind', tone: 'warning', icon: Clock }, 'on-track': { label: 'On track', tone: 'success', icon: CheckCircle2 }, 'timed-in': { label: 'Timed in', tone: 'info', icon: Clock }, all: { label: 'All', tone: 'neutral', icon: Circle }, new: { label: 'New', tone: 'neutral', icon: Circle }, eligible: { label: 'Eligible', tone: 'success', icon: CheckCircle2 }
};
export function StatusBadge({ status }: { status: string }) { const item = statuses[status.toLowerCase().replace(/\s+/g, '-')] ?? { label: status, tone: 'neutral', icon: Circle }; const Icon = item.icon; return <span className={`oj-badge oj-tone-${item.tone}`}><Icon size={14} aria-hidden="true" />{item.label}</span>; }
export type Segment<T extends string> = { value: T; label: string };
export function SegmentedControl<T extends string>({ options, value, onChange, label = 'Filter' }: { options: readonly Segment<T>[]; value: T; onChange: (value: T) => void; label?: string }) {
  const id = useId();
  return <div className="oj-segment" role="radiogroup" aria-label={label}>{options.map(option => <label key={option.value} className="oj-segment-item"><input type="radio" name={id} checked={option.value === value} onChange={() => onChange(option.value)} /><span>{option.label}</span></label>)}</div>;
}
export function Banner({ tone = 'info', title, children }: { tone?: 'info' | 'success' | 'warning' | 'error'; title?: string; children: ReactNode }) { const Icon = { info: Info, success: CheckCircle2, warning: AlertTriangle, error: AlertCircle }[tone]; return <div className={`oj-banner oj-tone-${tone === 'error' ? 'danger' : tone}`} role={tone === 'error' ? 'alert' : undefined}><Icon size={19} aria-hidden="true" /><div>{title && <strong>{title}</strong>}<div>{children}</div></div></div>; }
export function Modal({ open, onClose, title, description, children, footer, sheet = false }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; footer?: ReactNode; sheet?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null); const id = useId(); const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const dialog = ref.current; if (!dialog) return;
    if (open) {
      dialog.removeAttribute('data-closing');
      if (!dialog.open) dialog.showModal();
      return;
    }
    if (!dialog.open) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { dialog.close(); return; }
    dialog.dataset.closing = 'true';
    const timer = window.setTimeout(() => { if (dialog.open) dialog.close(); dialog.removeAttribute('data-closing'); }, 120);
    return () => window.clearTimeout(timer);
  }, [open]);
  return <dialog ref={ref} className={sheet ? 'sheet oj-modal' : 'dialog oj-modal'} aria-labelledby={`${id}-title`} aria-describedby={description ? `${id}-desc` : undefined} onCancel={event => { event.preventDefault(); closeRef.current(); }} onClick={event => { if (event.target === event.currentTarget) { const bounds = event.currentTarget.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose(); } }}><div className="oj-modal-inner"><div className="oj-grab" aria-hidden="true" /><header className="oj-modal-head"><div><h2 id={`${id}-title`}>{title}</h2>{description && <p id={`${id}-desc`} className="oj-hint">{description}</p>}</div><button type="button" className="oj-icon-button" aria-label="Close dialog" onClick={onClose}><X size={20} /></button></header><div className="oj-modal-body">{children}</div><footer className="oj-modal-footer">{footer ?? <Button variant="secondary" onClick={onClose}>Close</Button>}</footer></div></dialog>;
}
export function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmLabel = 'Confirm', destructive = false, loading = false }: { open: boolean; onClose: () => void; onConfirm: () => void | Promise<void>; title: string; description: string; confirmLabel?: string; destructive?: boolean; loading?: boolean }) { return <Modal open={open} onClose={onClose} title={title} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={destructive ? 'destructive' : 'primary'} onClick={() => void onConfirm()} loading={loading}>{confirmLabel}</Button></>}><p>{description}</p></Modal>; }
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) { return <div {...props} className={cx('skeleton oj-skeleton', className)} aria-hidden="true" />; }
export function EmptyState({ icon: Icon = Inbox, title, description, action }: { icon?: LucideIcon; title: string; description: string; action?: ReactNode }) { return <div className="oj-empty"><span className="oj-empty-icon"><Icon size={24} aria-hidden="true" /></span><h3>{title}</h3><p>{description}</p>{action}</div>; }
export function ErrorState({ title = 'Something went wrong', message, onRetry, loading }: { title?: string; message: string; onRetry: () => void; loading?: boolean }) { return <EmptyState icon={AlertCircle} title={title} description={message} action={<Button variant="secondary" loading={loading} onClick={onRetry}>Retry</Button>} />; }
type CupProgressProps = { approved: number; required: number; recorded?: number };
export function CupProgress({ approved, required, recorded = approved }: CupProgressProps) {
  const id = useId();
  const pending = Math.max(0, recorded - approved);
  const remaining = Math.max(0, required - approved);
  const toGo = Math.max(0, required - approved - pending);
  const fraction = (hours: number) => required > 0 ? Math.min(1, Math.max(0, hours / required)) : 0;
  const approvedHeight = fraction(approved) * 112;
  const recordedHeight = fraction(approved + pending) * 112;
  const complete = required > 0 && approved >= required;
  const percent = Math.round(fraction(approved) * 100);
  const cup = 'M49 62 H175 L166 139 Q161 174 112 174 Q63 174 58 139 Z';
  return <div className="oj-cup-hero">
    <div className="oj-cup-art" role="img" aria-label={`${percent}% complete, ${formatHours(approved)} of ${formatHours(required)} hours approved, ${formatHours(pending)} waiting for approval, ${formatHours(toGo)} to record`}>
      <svg viewBox="0 0 240 204" aria-hidden="true" focusable="false">
        <defs>
          <clipPath id={`${id}-cup`}><path d={cup}/></clipPath>
          <linearGradient id={`${id}-tea`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#edbd78"/><stop offset="1" stopColor="#a8622e"/></linearGradient>
          <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".2"/><stop offset="1" stopColor="#fff" stopOpacity=".035"/></linearGradient>
        </defs>
        <circle cx="116" cy="101" r="88" fill="none" stroke="#fff" strokeOpacity=".10"/><circle cx="116" cy="101" r="72" fill="none" stroke="#fff" strokeOpacity=".08"/>
        <ellipse cx="112" cy="186" rx="91" ry="9" fill="#092e20" opacity=".65"/>
        <path d="M175 77 H191 C225 77 222 127 168 137" fill="none" stroke="#c7e0d1" strokeWidth="8" strokeLinecap="round"/>
        <path d={cup} fill={`url(#${id}-glass)`}/>
        <g clipPath={`url(#${id}-cup)`}>
          <g className="oj-cup-liquid">
            <rect x="45" y={174-recordedHeight} width="135" height={recordedHeight} fill="#f4d59e"/>
            <rect x="45" y={174-approvedHeight} width="135" height={approvedHeight} fill={`url(#${id}-tea)`}/>
            {recordedHeight>0&&<path d={`M45 ${174-recordedHeight} Q77 ${169-recordedHeight} 112 ${174-recordedHeight} T180 ${174-recordedHeight}`} stroke="#ffebc7" strokeWidth="2" fill="none"/>}
          </g>
          <path d="M63 77 L70 134 Q73 149 82 155" fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="4" strokeLinecap="round"/>
        </g>
        <path d={cup} fill="none" stroke="#e4f1e9" strokeWidth="2.8" strokeLinejoin="round"/>
        <ellipse cx="112" cy="62" rx="63" ry="5" fill="#fff" fillOpacity=".06" stroke="#e4f1e9" strokeWidth="2"/>
        <path d="M35 182 H189" stroke="#c7e0d1" strokeWidth="3" strokeLinecap="round"/>
        {approved>0&&<g className="oj-cup-steam" fill="none" stroke="#e1eee5" strokeWidth="2.6" strokeLinecap="round"><path d="M92 46 C75 32 108 25 93 10"/><path d="M120 46 C103 32 136 25 121 10"/></g>}
        <rect x="79" y="98" width="66" height="40" rx="12" fill="#103b29" fillOpacity=".94"/>
        <text x="112" y="124" textAnchor="middle" fill="#fff" fontSize="21" fontWeight="700">{percent}%</text>
      </svg>
    </div>
    <div className="oj-cup-copy">
      <p className="oj-cup-number">{formatHours(approved)} <small>/ {formatHours(required)} h</small></p>
      <ul className="oj-cup-legend"><li><span className="oj-cup-swatch approved" aria-hidden="true"/>{formatHours(approved)} hours approved</li><li><span className="oj-cup-swatch pending" aria-hidden="true"/>{formatHours(pending)} hours waiting for approval</li><li><span className="oj-cup-swatch remaining" aria-hidden="true"/>{formatHours(toGo)} hours to record</li></ul>
      <p className="oj-cup-note">{formatHours(recorded)} hours recorded, {formatHours(remaining)} hours remaining to approve.</p>
      {complete ? <p className="oj-cup-complete"><CheckCircle2 size={18} aria-hidden="true"/>All hours approved</p> : approved === 0 && <p className="oj-cup-note">Your first approved hours will fill this.</p>}
    </div>
  </div>;
}
export const ProgressRing = CupProgress;

export function ProgressBar({ percent, status, label = 'Progress' }: { percent: number; status: string; label?: string }) {
  const value = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0));
  const key = status.toLowerCase().replace(/\s+/g, '-');
  const tone = ['at-risk','overdue','rejected','declined'].includes(key) ? 'danger' : ['behind','returned','pending'].includes(key) ? 'warning' : ['new','not-started','not-submitted'].includes(key) ? 'neutral' : 'success';
  return <div className="oj-progress-bar"><progress max={100} value={value} data-tone={tone} aria-label={label}/><span className="oj-progress-percent">{Math.round(value)}%</span><StatusBadge status={status}/></div>;
}
export function RatingControl({ label, value, onChange, disabled = false }: { label: string; value: Rating; onChange: (value: Rating) => void; disabled?: boolean }) {
  const name = useId();
  const options: readonly Rating[] = [1, 2, 3, 4, 5];
  return <fieldset className="oj-rating" disabled={disabled}><legend>{label}</legend>{options.map(rating => <label key={rating}><input type="radio" name={name} value={rating} checked={value === rating} onChange={() => onChange(rating)} aria-label={`${rating} out of 5`}/><span>{rating}</span></label>)}</fieldset>;
}
export function DemoBadge() { return <span className="oj-demo"><span aria-hidden="true" />Demo<span className="oj-demo-detail">, simulated data</span></span>; }
export function InlineHint({ children }: { children: ReactNode }) { return <p className="oj-inline-hint"><Info size={15} aria-hidden="true" />{children}</p>; }
export function HelpButton({ title = 'Help', tips }: { title?: string; tips: string[] }) { const [open, setOpen] = useState(false); return <><button type="button" className="oj-icon-button" aria-label={title} onClick={() => setOpen(true)}><HelpCircle size={20} /></button><Modal open={open} onClose={() => setOpen(false)} title={title}><ul className="oj-help-list">{tips.map(tip => <li key={tip}>{tip}</li>)}</ul></Modal></>; }
export interface Column<T> { key: string; header: string; render: (row: T) => ReactNode }
export function DataTable<T>({ columns, rows, rowKey, empty, caption, pageSize = 6, resetKey = '' }: { columns: readonly Column<T>[]; rows: readonly T[]; rowKey: (row: T) => string; empty?: ReactNode; caption?: string; pageSize?: number; resetKey?: string }) { const pagination = usePagination(rows, resetKey, pageSize); if (!rows.length) return <>{empty ?? <EmptyState title="Nothing here yet" description="New items will appear here." />}</>; return <div className="oj-paged-table"><div className="oj-table-wrap"><table className="oj-table">{caption && <caption className="sr-only">{caption}</caption>}<thead><tr>{columns.map(col => <th scope="col" key={col.key}>{col.header}</th>)}</tr></thead><tbody>{pagination.items.map(row => <tr key={rowKey(row)}>{columns.map(col => <td key={col.key}><span className="oj-cell-label" aria-hidden="true">{col.header}</span>{col.render(row)}</td>)}</tr>)}</tbody></table></div><Pagination {...pagination}/></div>; }

export type MenuItem = { label: string; onSelect: () => void; icon?: LucideIcon; danger?: boolean; checked?: boolean; disabled?: boolean };
export function Dropdown({ trigger, label, items, align = 'end' }: { trigger: ReactNode; label: string; items: MenuItem[]; align?: 'start' | 'end' }) {
  const [open, setOpen] = useState(false); const ref = useRef<HTMLDivElement>(null); const button = useRef<HTMLButtonElement>(null); const menu = useRef<HTMLDivElement>(null); const id = useId();
  const close = (restore = false) => { setOpen(false); if (restore) button.current?.focus(); };
  useEffect(() => { if (!open) return; menu.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus(); const outside = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); }; document.addEventListener('pointerdown', outside); return () => document.removeEventListener('pointerdown', outside); }, [open]);
  function keyDown(event: KeyboardEvent<HTMLDivElement>) { const buttons = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []); const index = buttons.indexOf(document.activeElement as HTMLButtonElement); if (event.key === 'Escape') { event.preventDefault(); close(true); } else if (event.key === 'Tab') { close(); } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) && buttons.length) { event.preventDefault(); const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length; buttons[next]?.focus(); } }
  return <div ref={ref} className="oj-dropdown"><button ref={button} type="button" className="oj-menu-trigger" aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(old => !old)} onKeyDown={event => { if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); } }}>{trigger}</button>{open && <div ref={menu} id={id} role="menu" aria-label={label} className={`oj-menu oj-menu-${align}`} onKeyDown={keyDown} onBlur={event => { if (!ref.current?.contains(event.relatedTarget)) setOpen(false); }}>{items.map(item => { const Icon = item.icon; return <button type="button" key={item.label} role={item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={item.checked} disabled={item.disabled} className={cx('oj-menu-item', item.danger && 'oj-menu-danger')} onClick={() => { close(true); item.onSelect(); }}>{Icon && <Icon size={17} aria-hidden="true" />}<span>{item.label}</span>{item.checked && <CheckCircle2 size={16} aria-hidden="true" />}</button>; })}</div>}</div>;
}
