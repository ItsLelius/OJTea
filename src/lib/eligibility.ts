import type { Attendance, Evaluation, Intern, RequirementDef, RequirementSubmission } from '../types';
import { getHours } from './hours';

export function getEligibility(intern: Intern, attendance: Attendance[], definitions: RequirementDef[], submissions: RequirementSubmission[], evaluations: Evaluation[]) {
  const hours = getHours(intern, attendance);
  const approvedRequirements = definitions.filter(def => submissions.some(s => s.internId === intern.id && s.requirementId === def.id && s.status === 'approved')).length;
  const conditions = [
    { id: 'hours', label: 'Required hours completed', met: hours.approved >= hours.required },
    { id: 'requirements', label: 'All requirements approved', met: approvedRequirements === definitions.length },
    { id: 'evaluation', label: 'Evaluation finalized', met: evaluations.some(e => e.internId === intern.id && e.finalized) },
  ];
  return { eligible: conditions.every(c => c.met), conditions, approvedRequirements, totalRequirements: definitions.length };
}
