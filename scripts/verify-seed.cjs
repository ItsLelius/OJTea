/* Run npm run test:seed. Compiles real domain helpers, then checks the seed snapshot.
 * No database or browser needed. Temporary compiled files are removed afterwards. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'ojtea-seed-'));
try {
  const compiler = path.join(root,'node_modules','typescript','bin','tsc');
  const args = ['--strict','--target','ES2020','--module','commonjs','--outDir',temp,'src/seed.ts','src/lib/format.ts','src/lib/hours.ts','src/lib/eligibility.ts','src/lib/validate.ts','src/types.ts'];
  const run = fs.existsSync(compiler) ? spawnSync(process.execPath,[compiler,...args],{cwd:root,stdio:'inherit'}) : spawnSync('tsc',args,{cwd:root,stdio:'inherit',shell:process.platform==='win32'});
  assert.equal(run.status,0,'TypeScript domain compilation failed');
  const {createSeed} = require(path.join(temp,'seed.js'));
  const {getHours,getRiskReasons,isTaskAssigned,getLatestSubmission} = require(path.join(temp,'lib/hours.js'));
  const {getEligibility} = require(path.join(temp,'lib/eligibility.js'));
  const {calculateHours} = require(path.join(temp,'lib/validate.js'));
  const {localDate} = require(path.join(temp,'lib/format.js'));
  const unique = (values,label) => assert.equal(new Set(values).size,values.length,`Duplicate ${label}`);
  // Check a full week, including weekend and Monday boundaries.
  for(let day=22;day<=28;day++) {
    const now = new Date(2026,10,day,13,30);
    const s=createSeed(now);
    assert.equal(s.interns.length,15);
    assert.equal(s.supervisors.length,2);
    unique([...s.interns,...s.supervisors].map(i=>i.email.toLowerCase()),'email');
    for(const key of ['interns','supervisors','attendance','journals','tasks','submissions','requirementDefs','requirementSubs','recordRequests','notifications']) unique(s[key].map(x=>x.id),key+' id');
    const ids=new Set(s.interns.map(i=>i.id));
    for(const key of ['attendance','journals','submissions','requirementSubs','evaluations','recordRequests']) for(const row of s[key]) assert(ids.has(row.internId),`Orphan ${key}`);
    unique(s.attendance.map(a=>`${a.internId}/${a.date}`),'daily shift');
    for(const a of s.attendance) {
      assert(a.date<localDate(now));
      assert(a.date>=s.interns.find(i=>i.id===a.internId).startDate);
      assert([1,2,3,4,5].includes(new Date(a.date+'T12:00:00').getDay()));
      assert.equal(calculateHours(a.timeIn,a.timeOut),a.hours);
      if(a.correction) assert(calculateHours(a.correction.proposedTimeIn,a.correction.proposedTimeOut)>0);
    }
    assert.equal(s.interns.reduce((n,i)=>n+getHours(i,s.attendance).approved,0),1910);
    assert.equal(s.interns.filter(i=>getHours(i,s.attendance).remaining===0).length,3);
    assert.equal(s.attendance.filter(a=>a.status==='pending'&&a.correction?.status!=='pending').length,4);
    assert.equal(s.attendance.filter(a=>a.correction?.status==='pending').length,1);
    for(const j of s.journals) assert(s.attendance.some(a=>a.internId===j.internId&&a.date===j.date));
    unique(s.journals.map(j=>`${j.internId}/${j.date}`),'daily journal');
    for(const t of s.tasks) if(t.assignedTo!=='all') assert(t.assignedTo.every(id=>ids.has(id)));
    for(const sub of s.submissions) {
      const t=s.tasks.find(t=>t.id===sub.taskId);
      assert(t&&isTaskAssigned(t,sub.internId));
      assert(sub.submittedAt>=t.createdAt);
      if(sub.returnedAt) assert(sub.returnedAt>=sub.submittedAt);
    }
    unique(s.submissions.map(x=>`${x.internId}/${x.taskId}/${x.version}`),'submission version');
    assert.equal(getLatestSubmission(s.submissions,'task-ui','elisa').version,2);
    unique(s.requirementSubs.map(x=>`${x.internId}/${x.requirementId}`),'requirement submission');
    for(const r of s.requirementSubs) assert(s.requirementDefs.some(d=>d.id===r.requirementId));
    unique(s.evaluations.map(x=>x.internId),'evaluation');
    unique(s.recordRequests.filter(x=>x.status!=='declined').map(x=>x.internId),'active record request');
    for(const r of s.recordRequests) {
      const intern=s.interns.find(i=>i.id===r.internId);
      assert(getEligibility(intern,s.attendance,s.requirementDefs,s.requirementSubs,s.evaluations).eligible);
      const evalRecord=s.evaluations.find(x=>x.internId===r.internId);
      assert(evalRecord.finalizedAt<=r.requestedAt);
      const lastShift=s.attendance.filter(a=>a.internId===r.internId&&a.status==='approved').sort((a,b)=>b.date.localeCompare(a.date))[0];
      assert(lastShift.date<=localDate(new Date(r.requestedAt)));
      if(r.issuedAt) assert(r.issuedAt>=r.requestedAt);
      assert(!getRiskReasons(intern,s.attendance,s.tasks,s.submissions,now).includes('No attendance in the last 3 days'));
    }
    for(const n of s.notifications) {
      assert(n.recipientRole==='supervisor'?n.recipientId==='all-supervisors':ids.has(n.recipientId));
      assert(new Date(n.createdAt)<=now);
      assert(n.link.startsWith('/'+n.recipientRole+'/'));
      const taskLink=n.link.match(/\/tasks\/(.+)$/);
      if(taskLink) assert(s.tasks.some(t=>t.id===taskLink[1]));
    }
    const pending=s.submissions.filter(x=>x.status==='submitted'&&getLatestSubmission(s.submissions,x.taskId,x.internId).id===x.id).length;
    if(day===28) console.log({interns:s.interns.length,attendance:s.attendance.length,journals:s.journals.length,tasks:s.tasks.length,submissions:s.submissions.length,requirements:s.requirementSubs.length,evaluations:s.evaluations.length,recordRequests:s.recordRequests.length,notifications:s.notifications.length,pendingTaskReviews:pending});
  }
  console.log('PASS: seven date fixtures; IDs, references, hours, workdays, review states, and eligibility are consistent.');
} finally {fs.rmSync(temp,{recursive:true,force:true});}
