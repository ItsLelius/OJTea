import { displayCopy } from '../lib/displayCopy';
import type { ReactNode } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Banner, Card, Skeleton } from './ui';
import { useOJTeaStore } from '../store';
import { getEligibility } from '../lib/eligibility';
import { validateUrl } from '../lib/validate';
import type { Intern, Evaluation, CriterionId } from '../types';
import { formatDate } from '../lib/format';

export const criteria: { id: CriterionId; label: string }[] = [
  {id:'quality',label:'Quality of work'}, {id:'punctuality',label:'Punctuality and attendance'},
  {id:'initiative',label:'Initiative'}, {id:'communication',label:'Communication'},
  {id:'teamwork',label:'Teamwork'}, {id:'professionalism',label:'Professionalism'},
];
export function useIntern() { return useOJTeaStore(s=>s.interns.find(i=>i.id===s.session.userId)); }
export function LoadingPage() { return <div className="oj-content-stack" role="status" aria-label="Loading page"><Skeleton className="h-10 w-64"/><Skeleton className="h-32"/><Skeleton className="h-48"/></div>; }
export function SafeLink({url,children}:{url:string;children?:ReactNode}) { return validateUrl(url)?<span className="secondary-text">Invalid link</span>:<a className="oj-task-link" href={url} target="_blank" rel="noopener noreferrer">{children??'Open submitted link (new tab)'}</a>; }
export function ActionError({error}:{error:string|null}) { return error?<Banner tone="error">{displayCopy(error)}</Banner>:null; }
export function Eligibility({intern}:{intern:Intern}) {
  const s=useOJTeaStore(); const result=getEligibility(intern,s.attendance,s.requirementDefs,s.requirementSubs,s.evaluations);
  return <Banner tone={result.eligible?'success':'warning'} title={result.eligible?'Eligible for an internship record':'Eligibility incomplete'}><ul className="oj-check-list">{result.conditions.map(c=><li key={c.id}>{c.met?<CheckCircle2 size={17} aria-hidden="true"/>:<XCircle size={17} aria-hidden="true"/>}<span>{c.met?'Met: ':'Not met: '}{c.label}</span></li>)}</ul></Banner>;
}
export function EvaluationSummary({evaluation}:{evaluation:Evaluation}) {
  const average=criteria.reduce((sum,c)=>sum+evaluation.ratings[c.id],0)/criteria.length;
  return <Card className="oj-content-stack"><div className="oj-dash-heading"><h2>Performance evaluation</h2><strong>{average.toFixed(2)} / 5</strong></div><dl className="oj-detail-list">{criteria.map(c=><div key={c.id}><dt>{c.label}</dt><dd>{evaluation.ratings[c.id]} / 5</dd></div>)}</dl><div><h3>Supervisor comments</h3><p className="oj-task-copy">{evaluation.comments||'No comments provided.'}</p></div>{evaluation.finalizedAt&&<p className="secondary-text">Finalized {formatDate(evaluation.finalizedAt)}</p>}</Card>;
}
