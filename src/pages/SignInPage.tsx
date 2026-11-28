import { useEffect, useRef, useState } from 'react';
import { Check, Search, ChevronDown, ChevronRight, ShieldCheck, Users } from 'lucide-react';
import { Button, Field, Input, SegmentedControl, EmptyState } from '../components/ui';
import { SkipLink } from '../components/Layout';
import { useOJTeaStore } from '../store';
import { useAction } from '../hooks/useAction';
import { validateEmail } from '../lib/validate';
import { ProfileAvatar } from '../components/ProfileAvatar';
import type { Role } from '../types';
import './SignInPage.css';

const logo = import.meta.glob<string>('../assets/OJTea-Logo.png', {
  eager: true,
  query: '?url',
  import: 'default',
})['../assets/OJTea-Logo.png'];

const roles = [
  { value: 'student', label: 'Intern' },
  { value: 'supervisor', label: 'Supervisor' },
] as const;

export default function SignInPage() {
  useEffect(()=>{ document.title = "Sign in | OJTea"; }, []);
  const [role, setRole] = useState<Role>('student');
  const [email, setEmail] = useState('');
  const [accountSearch, setAccountSearch] = useState('');
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const interns = useOJTeaStore(s => s.interns);
  const supervisors = useOJTeaStore(s => s.supervisors);
  const signIn = useAction(useOJTeaStore(s => s.signIn), { successMessage: 'Signed in to your workspace.' });
  const busy = signIn.status === 'loading';
  const accounts = role === 'student' ? interns : supervisors;
  const visibleAccounts = accounts.filter(a => `${a.name} ${a.email}`.toLowerCase().includes(accountSearch.trim().toLowerCase()));
  const error = touched ? validateEmail(email) : undefined;
  const accountsRef = useRef<HTMLDetailsElement>(null);
  const accountTriggerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      const details = accountsRef.current;
      if (details?.open && event.target instanceof Node && !details.contains(event.target)) {
        details.open = false;
      }
    }
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, []);

  function closeAccounts(restoreFocus = false) {
    if (accountsRef.current) accountsRef.current.open = false;
    setAccountSearch('');
    if (restoreFocus) accountTriggerRef.current?.focus();
  }

  return (
    <div className="oj-login">
      <div className="oj-login-ambient" aria-hidden="true">
        <span className="oj-login-mist oj-login-mist-a" />
        <span className="oj-login-mist oj-login-mist-b" />
        <span className="oj-login-mist oj-login-mist-c" />
      </div>
      <SkipLink />
      <main id="main-content" tabIndex={-1} className="oj-login-main">
        <div className="oj-login-content">
          <header className="oj-login-header">
            <div className="oj-login-brand">
              {logo && <img className="oj-login-logo" src={logo} alt="" width={32} height={32} decoding="async" />}
              <span className="oj-login-wordmark">OJTea</span>
            </div>
          </header>
          <div className="oj-login-intro">
            <h1>Login to your account</h1>
            <p>Enter your email to access your workspace.</p>
          </div>

          <div className="oj-login-role">
            <p className="oj-login-label">Sign in as</p>
            <SegmentedControl options={roles} value={role} label="Account role" onChange={value => {
              if (busy) return;
              closeAccounts();
              setRole(value);
              setEmail('');
              setTouched(false);
              setServerError(null);
            }} />
          </div>

          <form className="oj-login-form" noValidate onSubmit={async e => {
            e.preventDefault();
            if (busy) return;
            setTouched(true);
            setServerError(null);
            if (validateEmail(email)) return;
            const result = await signIn.run(role, email);
            if (!result.ok) setServerError(result.error);
          }}>
            <Field label="Email address" required error={error || serverError} hint={error || serverError ? undefined : "Use a registered email."}>
              <Input type="email" autoComplete="email" value={email} disabled={busy} onBlur={() => setTouched(true)} onChange={e => {
                setEmail(e.target.value);
                setServerError(null);
              }} placeholder="name@example.com" />
            </Field>
            <Button type="submit" loading={busy}>Continue</Button>
          </form>

          <details ref={accountsRef} className="oj-login-accounts" onKeyDown={event => {
            if (event.key === 'Escape' && accountsRef.current?.open) {
              event.preventDefault();
              closeAccounts(true);
            }
          }} onBlur={event => {
            if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) closeAccounts();
          }}>
            <summary ref={accountTriggerRef} className="oj-login-accounts-heading">
              <Users size={17} aria-hidden="true" />
              <span>Choose an account</span>
              <ChevronDown className="oj-login-disclosure" size={17} aria-hidden="true" />
            </summary>
            <div className="oj-login-account-popover">
            <p className="oj-login-account-hint">Select an account</p>
            {accounts.length > 6 && <div className="oj-login-account-search"><Search size={16} aria-hidden="true"/><input aria-label="Search accounts" placeholder="Search name or email…" value={accountSearch} onChange={e=>setAccountSearch(e.target.value)}/></div>}
            {accounts.length ? (
              <div className="oj-login-account-list">
                {visibleAccounts.map(account => {
                  const selected = email.toLowerCase() === account.email.toLowerCase();
                  return (
                    <button key={account.id} type="button" className="oj-login-account" aria-pressed={selected} disabled={busy} onClick={() => {
                      setEmail(account.email);
                      setTouched(false);
                      setServerError(null);
                      closeAccounts(true);
                    }}>
                      <ProfileAvatar id={account.id} name={account.name} className="oj-login-avatar"/>
                      <span className="oj-login-account-copy">
                        <strong>{account.name}</strong>
                        <small>{account.email}</small>
                      </span>
                      {selected ? <Check className="oj-login-account-check" size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
                    </button>
                  );
                })}
                {visibleAccounts.length === 0 && <p className="oj-login-account-hint">No matching accounts.</p>}
              </div>
            ) : (
              <EmptyState icon={Users} title="No accounts available" description="No accounts are registered for this role for this workspace." />
            )}
            </div>
          </details>

          <div className="oj-login-notice">
            <ShieldCheck size={18} aria-hidden="true" />
            <p>No password is needed. Your email identifies your account.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
