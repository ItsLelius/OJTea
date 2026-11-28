import { PageHeader } from '../../components/Layout';
import { Card, EmptyState } from '../../components/ui';
import { EvaluationSummary } from '../../components/Workflow';
import { useOJTeaStore } from '../../store';
export default function Evaluation(){const evaluation=useOJTeaStore(s=>s.evaluations.find(e=>e.internId===s.session.userId&&e.finalized));return <><PageHeader title="Evaluation" description="View your finalized performance evaluation."/>{evaluation?<EvaluationSummary evaluation={evaluation}/>:<Card><EmptyState title="Not yet available" description="Your supervisor has not finalized your evaluation. Draft evaluations are private to the supervisor."/></Card>}</>;}
