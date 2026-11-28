/**
 * OJTea | Presentation seed data (fictional records).
 * --------------------------------------------------------------------------
 * EDIT THIS FILE to change the starting accounts, hours, work, and review queues.
 * createSeed() runs when the browser has no saved OJTea data. The store persists
 * subsequent user actions; it never silently overwrites an existing workspace.
 * Dates are generated relative to the first launch; completed shifts are on weekdays.
 * Links use example.com placeholders, not real private documents or repositories.
 */
import type { Attendance, Evaluation, Intern, Journal, Notification, RecordRequest, RequirementDef, RequirementSubmission, Session, Submission, Supervisor, Task } from './types';
import { daysAgo } from './lib/format';

export interface DemoData {
  session: Session;
  interns: Intern[];
  supervisors: Supervisor[];
  attendance: Attendance[];
  journals: Journal[];
  tasks: Task[];
  submissions: Submission[];
  requirementDefs: RequirementDef[];
  requirementSubs: RequirementSubmission[];
  evaluations: Evaluation[];
  recordRequests: RecordRequest[];
  notifications: Notification[];
}

export const DEMO_COMPANY = 'CCIS Tech Solutions';

// 01 — Supervisor accounts (same accounts as the original project).
export function createDemoSupervisors(): Supervisor[] {
  return [
    { id: 'lelius', name: 'Lelius E. Lawas', email: 'leliuslawas@gmail.com', company: DEMO_COMPANY },
    { id: 'johnmark', name: 'John Mark Dayaday', email: 'johnmarkdayaday@gmail.com', company: DEMO_COMPANY },
  ];
}

// 02 — Intern roster and attendance plan. All required hours are 240.
// approved: target hours to seed, pending: completed shifts awaiting approval.
// gap: number of calendar days since the most recent seeded workday.
// New starters have no attendance; delayed interns have older shifts.
const roster = [
  { id:'ana', name:'Ana Reyes', email:'ana.reyes', approved:120, pending:1, gap:1 },
  { id:'ben', name:'Ben Santos', email:'ben.santos', approved:40, pending:0, gap:6 },
  { id:'chloe', name:'Chloe Dizon', email:'chloe.dizon', approved:240, pending:0, gap:1 },
  { id:'dennis', name:'Dennis Villanueva', email:'dennis.villanueva', approved:0, pending:0, gap:1 },
  { id:'elisa', name:'Elisa Tan', email:'elisa.tan', approved:230, pending:1, gap:1 },
  { id:'francis', name:'Francis Lim', email:'francis.lim', approved:96, pending:1, gap:1 },
  { id:'gabrielle', name:'Gabrielle Cruz', email:'gabrielle.cruz', approved:176, pending:0, gap:1 },
  { id:'hannah', name:'Hannah Bautista', email:'hannah.bautista', approved:240, pending:0, gap:4 },
  { id:'ivan', name:'Ivan Mendoza', email:'ivan.mendoza', approved:64, pending:0, gap:7 },
  { id:'jasmine', name:'Jasmine Flores', email:'jasmine.flores', approved:144, pending:1, gap:1 },
  { id:'kyle', name:'Kyle Ramos', email:'kyle.ramos', approved:208, pending:0, gap:1 },
  { id:'liana', name:'Liana Garcia', email:'liana.garcia', approved:0, pending:0, gap:1 },
  { id:'marco', name:'Marco Navarro', email:'marco.navarro', approved:240, pending:0, gap:12 },
  { id:'nicole', name:'Nicole Aquino', email:'nicole.aquino', approved:80, pending:1, gap:1 },
  { id:'owen', name:'Owen Castillo', email:'owen.castillo', approved:32, pending:0, gap:5 },
] as const;

export function createSeed(now = new Date()): DemoData {
  const date = (days: number) => daysAgo(days, now);
  const stamp = (days: number, time = '12:00') => new Date(`${date(days)}T${time}:00`).toISOString();
  // Start at least yesterday: no seed creates completed attendance in the future.
  const workdays = (count: number, gap = 1) => {
    const days: number[] = [];
    for (let day = gap; days.length < count; day++) {
      const weekday = new Date(`${date(day)}T12:00:00`).getDay();
      if (weekday !== 0 && weekday !== 6) days.push(day);
    }
    return days;
  };
  const latest = workdays(1)[0];
  const company = DEMO_COMPANY;
  const interns: Intern[] = roster.map(person => ({
    id: person.id, name: person.name, email: `${person.email}@ojtea.demo`, company,
    requiredHours: 240, startDate: date(person.approved === 0 ? 0 : 55),
  }));
  const supervisors = createDemoSupervisors();
  const name = (id: string) => interns.find(i => i.id === id)?.name ?? id;

  // 03 — Attendance: one realistic shift per workday, including approval queues.
  const clock = (minutes:number) => `${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
  const shift = (internId: string, day: number, status: Attendance['status'], hours = 8): Attendance => {
    // Small deterministic variations in arrival times; duration always matches hours.
    const start = 480 + [-5,0,5,10,0][(day+internId.length)%5];
    return { id:`att-${internId}-${day}`, internId, date:date(day), timeIn:clock(start),
      timeOut:clock(start+hours*60), hours, status,
      rejectReason:status==='rejected'?'Recorded time does not match the duty log. Please request a correction.':null,
      correction:null };
  };
  const attendance: Attendance[] = [];
  for (const person of roster) {
    const days = workdays(Math.ceil(person.approved / 8) + person.pending, person.gap);
    days.slice(0, person.pending).forEach(day => attendance.push(shift(person.id, day, 'pending')));
    let remaining: number = person.approved;
    for (const day of days.slice(person.pending)) {
      const hours = Math.min(8, remaining);
      attendance.push(shift(person.id, day, 'approved', hours));
      remaining -= hours;
    }
  }
  // A missed time-out correction and a separately rejected entry for demonstration.
  const correctionEntry = attendance.find(a => a.internId === 'ana' && a.status === 'pending')!;
  correctionEntry.timeIn = '08:00';
  correctionEntry.timeOut = '16:00';
  correctionEntry.correction = { reason:'I signed out at 4:30 PM but recorded 4:00 PM.', proposedTimeIn:'08:00', proposedTimeOut:'16:30', status:'pending', rejectReason:null };
  const benRejectedDay = workdays(6, 6)[5];
  attendance.push(shift('ben', benRejectedDay, 'rejected', 6));

  // 04 — Accomplishment journals: actual technical work and supervisor feedback.
  const journals: Journal[] = [];
  const journalTopics: Record<string, [string, string, string]> = {
    ana:['Updated the project requirements and dashboard wireframes.','Learned to translate user needs into clear interface requirements.','Good structure. Add acceptance criteria for the next iteration.'],
    ben:['Reproduced validation errors in the attendance form.','Learned to document reproducible test steps.','Include expected and actual results for each case.'],
    chloe:['Prepared the final user guide and handover checklist.','Learned how to document a complete release.','Clear handover documentation; well done.'],
    elisa:['Improved responsive layouts for the intern workspace.','Learned to test layouts at different screen sizes.','Good improvements. Verify the mobile navigation too.'],
    francis:['Implemented input validation for the equipment inventory form.','Learned to handle invalid values and empty submissions.','Add test cases for boundary values.'],
    gabrielle:['Refined the user onboarding flow and navigation labels.','Learned to reduce ambiguity in interface copy.','The updated labels are clearer and more consistent.'],
    hannah:['Completed the database schema review and documented relationships.','Learned to verify referential integrity.','Well organized and ready for handover.'],
    ivan:['Investigated duplicate entries in a test dataset.','Learned why validation and unique identifiers matter.','Document the fix and rerun the tests.'],
    jasmine:['Created test cases for role-based access and form validation.','Learned to separate functional and usability testing.','Good coverage of the main workflows.'],
    kyle:['Reviewed accessibility and keyboard navigation.','Learned to identify missing focus indicators.','Excellent notes. Include before-and-after evidence.'],
    marco:['Finished deployment notes and the acceptance testing checklist.','Learned to prepare a maintainable project handover.','All required documentation is complete.'],
    nicole:['Organized the UI component library and color tokens.','Learned the importance of design consistency.','Keep component names descriptive.'],
    owen:['Reviewed the existing source code and listed defects.','Learned to write actionable issue reports.','Prioritize the blocking defects first.'],
  };
  for (const [internId, [activities, lessons, feedback]] of Object.entries(journalTopics)) {
    const shifts = attendance.filter(a=>a.internId===internId && a.status==='approved').sort((a,b)=>b.date.localeCompare(a.date));
    if (!shifts.length) continue;
    journals.push({ id:`j-${internId}-1`, internId, date:shifts[0].date, activities, lessons, status:'reviewed', feedback });
  }
  for (const internId of ['ana','elisa','francis','jasmine','nicole']) {
    const pending = attendance.find(a=>a.internId===internId && a.status==='pending')!;
    journals.push({id:`j-${internId}-2`, internId, date:pending.date, activities:journalTopics[internId][0]+' Checked the changes with the team and updated the work log.', lessons:'Learned to communicate progress and document remaining issues.', status:'submitted', feedback:null});
  }

  // 05 — Assignments: past, upcoming, approved, awaiting review, and revisions.
  const tasks: Task[] = [
    {id:'task-doc',title:'Prepare project documentation',instructions:'Submit a shareable document covering requirements, workflows and screenshots.',dueDate:date(-3),assignedTo:['ana','gabrielle'],method:'file-link',createdAt:stamp(9)},
    {id:'task-ui',title:'Dashboard prototype',instructions:'Submit the repository link and describe the responsive layout changes.',dueDate:date(-5),assignedTo:['ana','elisa','nicole'],method:'repository',destinationUrl:'https://example.com/repository',createdAt:stamp(12)},
    {id:'task-test',title:'Complete functional testing',instructions:'Include test cases, expected results, actual results and evidence.',dueDate:date(4),assignedTo:['ben','ivan','jasmine'],method:'external',destinationUrl:'https://example.com/testing',createdAt:stamp(14)},
    {id:'task-validation',title:'Improve form validation',instructions:'Document validation rules and submit the updated source code.',dueDate:date(-4),assignedTo:['francis','owen'],method:'repository',createdAt:stamp(8)},
    {id:'task-a11y',title:'Accessibility review',instructions:'Check keyboard navigation, focus states, and text contrast.',dueDate:date(-2),assignedTo:['kyle','jasmine'],method:'file-link',createdAt:stamp(7)},
    {id:'task-handover',title:'Final handover package',instructions:'Submit the user guide, acceptance checklist and project notes.',dueDate:date(1),assignedTo:['chloe','hannah','marco'],method:'file-link',createdAt:stamp(15)},
    {id:'task-onboarding',title:'Read the internship handbook',instructions:'Submit a short summary of the workplace guidelines.',dueDate:date(-7),assignedTo:['dennis','liana'],method:'file-link',createdAt:stamp(1)},
  ];
  const submissions: Submission[] = [];
  const submit = (internId:string, taskId:string, status:Submission['status'], day:number, comment:string|null, version=1, returnedDay?:number) => {
    const task = tasks.find(t=>t.id===taskId)!;
    submissions.push({id:`sub-${internId}-${taskId}-${version}`,taskId,internId,url:`https://example.com/ojtea/${internId}/${taskId}/v${version}`,title:task.title,note:version>1?'Updated based on the supervisor’s feedback.':'Work is ready for review.',status,comment,version,submittedAt:stamp(day),...(returnedDay!==undefined?{returnedAt:stamp(returnedDay)}:{})});
  };
  submit('ana','task-doc','submitted',1,null);
  submit('ana','task-ui','approved',3,'Responsive layout looks good.');
  submit('gabrielle','task-doc','approved',2,'The requirements and workflows are complete.');
  submit('elisa','task-ui','returned',7,'Fix the mobile overflow and resubmit.',1,5);
  submit('elisa','task-ui','submitted',1,null,2);
  submit('nicole','task-ui','submitted',1,null);
  submit('ben','task-test','returned',9,'Include expected and actual results for every test.',1,6);
  submit('jasmine','task-test','approved',5,'Test cases are clear and complete.');
  submit('francis','task-validation','submitted',1,null);
  submit('kyle','task-a11y','approved',2,'Good accessibility findings.');
  for (const internId of ['chloe','hannah','marco']) submit(internId,'task-handover','approved',internId==='marco'?10:5,'Handover approved. All requested files are covered.');

  // 06 — Requirements: approved, pending, returned, and missing documents.
  const requirementDefs: RequirementDef[] = [
    {id:'resume',name:'Resume/CV',description:'Provide a link to your current resume.'},
    {id:'moa',name:'Memorandum of Agreement',description:'Provide a link to your signed agreement.'},
    {id:'consent',name:'Parent/Guardian Consent',description:'Provide a link to your consent form.'},
    {id:'medical',name:'Medical Certificate',description:'Provide a link to your medical certificate.'},
    {id:'insurance',name:'Insurance Proof',description:'Provide a link to proof of insurance.'},
  ];
  const requirementSubs: RequirementSubmission[] = [];
  const req = (internId:string, requirementId:string, status:RequirementSubmission['status']) => requirementSubs.push({
    id:`req-${internId}-${requirementId}`,internId,requirementId,status,url:`https://example.com/ojtea/${internId}/${requirementId}`,note:'Uploaded for verification.',comment:status==='returned'?'Please submit a complete, readable copy.':null,
  });
  for (const person of roster) {
    if (person.approved === 0) continue;
    for (const def of requirementDefs) {
      if (['ivan','owen'].includes(person.id) && ['medical','insurance'].includes(def.id)) continue;
      if (person.id==='ben' && def.id==='medical') continue;
      const status = def.id==='insurance' && ['elisa','ben'].includes(person.id) ? 'returned' : def.id==='consent' && ['ana','francis','nicole'].includes(person.id) ? 'submitted' : 'approved';
      req(person.id,def.id,status);
    }
  }

  // 07 — Performance evaluations and mutually exclusive active record requests.
  const evaluation = (internId:string, finalized:boolean, comments:string): Evaluation => ({internId,ratings:{quality:5,punctuality:4,initiative:4,communication:5,teamwork:5,professionalism:5},comments,finalized,finalizedAt:finalized?stamp(internId==='marco'?9:1,internId==='chloe'?'17:00':'13:00'):null});
  const evaluations: Evaluation[] = [
    evaluation('chloe',true,'Consistently dependable; completed the assigned work and handover.'),
    evaluation('hannah',true,'Delivered reliable work and clear technical documentation.'),
    evaluation('marco',true,'Strong teamwork and professional handover.'),
    evaluation('elisa',false,'Good progress. Finish the remaining hours and requirements.'),
    evaluation('kyle',false,'Strong accessibility review. Continue documenting findings.'),
  ];
  const recordRequests: RecordRequest[] = [
    {id:'record-chloe-request',internId:'chloe',status:'requested',declineReason:null,requestedAt:stamp(1,'18:00'),issuedAt:null},
    {id:'record-hannah-issued',internId:'hannah',status:'issued',declineReason:null,requestedAt:stamp(1,'14:00'),issuedAt:stamp(1,'16:00')},
    // Historical declined request; the intern can now request a record again.
    {id:'record-marco-declined',internId:'marco',status:'declined',declineReason:'Please confirm the spelling of your name before issuance.',requestedAt:stamp(7),issuedAt:null},
  ];

  // 08 — Notifications correspond to real items in the queues above.
  const notifications: Notification[] = [];
  function notice(recipientRole:Notification['recipientRole'], recipientId:string, message:string, link:string, day:number, read=false, time='12:00') {
    notifications.push({id:`notice-${notifications.length+1}`,recipientRole,recipientId,message,link,read,createdAt:stamp(day,time)});
  }
  for (const entry of attendance.filter(a=>a.status==='pending')) {
    const day = Math.round((new Date(`${date(0)}T12:00:00`).getTime()-new Date(`${entry.date}T12:00:00`).getTime())/86400000);
    notice('supervisor','all-supervisors',`${name(entry.internId)} ${entry.correction?'requested an attendance correction.':'submitted attendance for approval.'}`,entry.correction?'/supervisor/attendance?view=corrections':'/supervisor/attendance',day,false,'17:00');
  }
  for (const journal of journals.filter(j=>j.status==='submitted')) notice('supervisor','all-supervisors',`${name(journal.internId)} submitted an accomplishment journal.`,'/supervisor/journals',latest,false,'18:00');
  for (const sub of submissions.filter(s=>s.status==='submitted')) notice('supervisor','all-supervisors',`${name(sub.internId)} submitted ${sub.title.toLowerCase()} for review.`,`/supervisor/tasks/${sub.taskId}`,1,false,'15:00');
  for (const item of requirementSubs.filter(r=>r.status==='submitted')) notice('supervisor','all-supervisors',`${name(item.internId)} submitted a requirement.`,'/supervisor/requirements',2);
  notice('supervisor','all-supervisors','Chloe Dizon requested an internship record.','/supervisor/records',1,false,'18:00');
  notice('supervisor','all-supervisors','Hannah Bautista’s internship record was issued.','/supervisor/records',1,true,'16:00');
  for (const journal of journals.filter(j=>j.status==='reviewed')) notice('student',journal.internId,'Your accomplishment journal was reviewed. Read your supervisor’s feedback.','/student/journals',1,true);
  notice('student','ben','Your testing submission was returned for revision.','/student/tasks/task-test',6);
  notice('student','elisa','Please resubmit your insurance proof.','/student/requirements',2);
  notice('student','chloe','Your performance evaluation is now available.','/student/evaluation',1,false,'17:00');
  notice('student','hannah','Your internship record is ready to print.','/student/records',1,false,'16:00');
  notice('student','marco','Your performance evaluation is now available.','/student/evaluation',9);
  for (const internId of ['dennis','liana']) notice('student',internId,'Welcome to CCIS Tech Solutions. Review your assigned onboarding task.','/student/tasks/task-onboarding',1);

  // 09 — The store consumes this single typed snapshot.
  return {session:{role:null,userId:null},interns,supervisors,attendance,journals,tasks,submissions,requirementDefs,requirementSubs,evaluations,recordRequests,notifications};
}
