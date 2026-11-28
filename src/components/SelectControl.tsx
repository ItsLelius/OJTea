import { Children, isValidElement, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement, SelectHTMLAttributes, OptionHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from 'lucide-react';

type Props = SelectHTMLAttributes<HTMLSelectElement> & { searchable?: boolean; searchPlaceholder?: string };
type Position = { left: number; top: number; width: number; maxHeight: number; above: boolean };

/** A themed single-choice combobox with an underlying form-compatible select. */
export default function SelectControl({ className, children, id, value, defaultValue, disabled, required, multiple, size, onChange, searchable, searchPlaceholder = 'Search options…', ...props }: Props) {
  const options = Children.toArray(children).filter((child): child is ReactElement<OptionHTMLAttributes<HTMLOptionElement>> => isValidElement(child) && child.type === 'option').map(child => ({ value: String(child.props.value ?? child.props.children ?? ''), label: String(child.props.children ?? ''), disabled: Boolean(child.props.disabled) }));
  const uid = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const native = useRef<HTMLSelectElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [internal, setInternal] = useState(String(defaultValue ?? options[0]?.value ?? ''));
  const selected = String(value ?? internal);
  const [position, setPosition] = useState<Position | null>(null);
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const optionList = useRef<HTMLDivElement>(null);
  const canSearch = searchable ?? options.length >= 9;
  const search = useRef({ text: '', time: 0 });
  const listId = `${uid}-options`;
  const open = position !== null;
  const selectedIndex = options.findIndex(o => o.value === selected);
  const visible = options.map((o,i) => ({...o, i})).filter(o => !canSearch || o.label.toLowerCase().includes(query.trim().toLowerCase()));
  const enabled = visible.filter(o => !o.disabled).map(o => o.i);
  const label = (s: string) => /^[a-z][a-z-]*$/.test(s) ? s[0].toUpperCase() + s.slice(1).replace(/-/g,' ') : s;

  function close() { setPosition(null); setQuery(''); }
  function show(index = selectedIndex) {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect || disabled || !options.some(o=>!o.disabled)) return;
    setQuery('');
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const desired = Math.min(320, options.length * 44 + 12 + (canSearch ? 48 : 0));
    const flip = below < desired && above > below;
    const width = Math.min(Math.max(rect.width, canSearch ? 230 : 160), window.innerWidth - 24);
    setPosition({ left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)), top: flip ? rect.top - 6 : rect.bottom + 6, width, maxHeight: Math.max(44, Math.min(320, flip ? above : below)), above: flip });
    setActive(options[index] && !options[index].disabled ? index : options.findIndex(o=>!o.disabled));
    search.current = { text: '', time: 0 };
  }
  function commit(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    const el = native.current;
    if (el && option.value !== selected) {
      el.value = option.value;
      // React receives a real change event with the original HTMLSelectElement target.
      el.dispatchEvent(new Event('change', { bubbles: true }));
      if (value === undefined) setInternal(option.value);
    }
    close();
    trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!trigger.current?.contains(e.target as Node) && !menu.current?.contains(e.target as Node)) setPosition(null); };
    const scroll = (e: Event) => { if (!(e.target instanceof Node) || !menu.current?.contains(e.target)) setPosition(null); };
    const resize = () => setPosition(null);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', resize);
    return () => { document.removeEventListener('pointerdown', outside); window.removeEventListener('scroll', scroll, true); window.removeEventListener('resize', resize); };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const list = optionList.current;
    const row = list?.querySelector<HTMLElement>('[data-active="true"]');
    if (list && row) {
      const a = row.getBoundingClientRect(), b = list.getBoundingClientRect();
      if (a.top < b.top) list.scrollTop -= b.top - a.top;
      else if (a.bottom > b.bottom) list.scrollTop += a.bottom - b.bottom;
    }
  }, [open, active]);
  useEffect(() => { if (open && canSearch) searchInput.current?.focus({preventScroll:true}); }, [open, canSearch]);
  function keyDown(e: KeyboardEvent<HTMLElement>) {
    const typing = e.target === searchInput.current;
    if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); close(); trigger.current?.focus({preventScroll:true}); return; }
    if (e.key === 'Tab') { if (typing) trigger.current?.focus({preventScroll:true}); close(); return; }
    if (e.key === 'Enter' || (!typing && e.key === ' ')) { e.preventDefault(); if (open) { if (enabled.includes(active)) commit(active); } else show(); return; }
    if (['ArrowDown','ArrowUp'].includes(e.key) || (!typing && ['Home','End'].includes(e.key))) {
      e.preventDefault();
      if (!enabled.length) return;
      if (!open) { show(e.key === 'Home' ? enabled[0] : e.key === 'End' ? enabled[enabled.length-1] : selectedIndex); return; }
      const at = enabled.indexOf(active);
      setActive(e.key === 'Home' ? enabled[0] : e.key === 'End' ? enabled[enabled.length-1] : enabled[Math.max(0,Math.min(enabled.length-1,at+(e.key==='ArrowDown'?1:-1)))]);
      return;
    }
    if (!typing && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const now = Date.now();
      const term = (now - search.current.time < 700 ? search.current.text : '') + e.key.toLowerCase();
      if (!open) show();
      search.current = { text: term, time: now };
      const match = enabled.find(i => options[i].label.toLowerCase().startsWith(term));
      if (match !== undefined) setActive(match);
    }
  }
  // Keep native fallback for multiple-choice or grouped option sets, neither used by OJTea filters.
  if (multiple || (size !== undefined && size > 1) || options.length !== Children.toArray(children).length) return <span className="oj-select"><select {...props} id={id} value={value} defaultValue={defaultValue} disabled={disabled} required={required} multiple={multiple} size={size} onChange={onChange} className={`oj-control ${className ?? ''}`}>{children}</select><ChevronDown size={16} aria-hidden="true"/></span>;
  return <span className="oj-custom-select">
    <select {...props} ref={native} id={id ? `${id}-native` : undefined} value={value} defaultValue={value === undefined ? defaultValue : undefined} disabled={disabled} required={required} onChange={onChange} onInvalid={e=>{props.onInvalid?.(e);e.preventDefault();trigger.current?.focus();}} tabIndex={-1} aria-hidden="true" className="oj-select-native">{children}</select>
    <button ref={trigger} id={id} type="button" className={`oj-control oj-select-trigger ${className ?? ''}`} role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined} aria-activedescendant={open ? `${listId}-${active}` : undefined} aria-label={props['aria-label']} aria-labelledby={props['aria-labelledby']} aria-describedby={props['aria-describedby']} aria-invalid={props['aria-invalid']} aria-required={required || undefined} disabled={disabled} onClick={()=>open?close():show()} onKeyDown={keyDown} onBlur={e=>{if(!menu.current?.contains(e.relatedTarget as Node))close();}}>
      <span>{label(options[selectedIndex]?.label || 'Select an option')}</span><ChevronDown size={16} aria-hidden="true"/>
    </button>
    {position && createPortal(<div ref={menu} className="oj-select-menu" style={{left:position.left,top:position.top,width:position.width,maxHeight:position.maxHeight,transform:position.above?'translateY(-100%)':undefined}}>
      {canSearch && <div className="oj-select-search"><Search size={16} aria-hidden="true"/><input ref={searchInput} value={query} placeholder={searchPlaceholder} aria-label={searchPlaceholder} role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls={listId} aria-activedescendant={enabled.includes(active)?`${listId}-${active}`:undefined} onKeyDown={keyDown} onChange={e=>{const q=e.target.value;setQuery(q);setActive(options.findIndex(o=>!o.disabled&&o.label.toLowerCase().includes(q.trim().toLowerCase())));}} onBlur={e=>{if(!menu.current?.contains(e.relatedTarget as Node)&&e.relatedTarget!==trigger.current)close();}}/></div>}
      <div ref={optionList} id={listId} role="listbox" aria-label={props['aria-label'] || 'Available options'} className="oj-select-options">{visible.length?visible.map(option=><div key={`${option.value}-${option.i}`} id={`${listId}-${option.i}`} role="option" aria-selected={option.value===selected} aria-disabled={option.disabled||undefined} data-active={option.i===active} className="oj-select-option" onPointerDown={e=>e.preventDefault()} onPointerMove={e=>{if(e.pointerType==='mouse'&&!option.disabled)setActive(option.i);}} onClick={()=>commit(option.i)}><span>{label(option.label)}</span>{option.value===selected&&<Check size={16} aria-hidden="true"/>}</div>):<p className="oj-select-empty" role="status">No matching options</p>}</div></div>, trigger.current?.closest('dialog') ?? document.body)}
  </span>;
}
