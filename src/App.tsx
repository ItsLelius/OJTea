import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/Layout';
import { ToastProvider } from './components/ui';
import { useOJTeaStore } from './store';
import type { Role } from './types';
import SignInPage from './pages/SignInPage';
import StudentDashboard from './pages/student/Dashboard';
import StudentAttendance from './pages/student/Attendance';
import AttendanceReview from './pages/supervisor/AttendanceReview';
import SupervisorDashboard from './pages/supervisor/Dashboard';
import NotFound from './pages/NotFound';
import StudentTasks, { TaskDetail as StudentTaskDetail } from './pages/student/Tasks';
import SupervisorTasks, { NewTask, TaskDetail as SupervisorTaskDetail } from './pages/supervisor/Tasks';

import StudentJournals from './pages/student/Journals';
import JournalReview from './pages/supervisor/JournalReview';
import StudentRequirements from './pages/student/Requirements';
import SupervisorRequirements from './pages/supervisor/Requirements';
import Interns, { InternDetail } from './pages/supervisor/Interns';
import StudentEvaluation from './pages/student/Evaluation';
import SupervisorEvaluation, { EvaluationForm } from './pages/supervisor/Evaluation';
import StudentRecords from './pages/student/Records';
import SupervisorRecords from './pages/supervisor/Records';
import StudentNotifications from './pages/student/Notifications';
import SupervisorNotifications from './pages/supervisor/Notifications';
import RecordPrint from './pages/RecordPrint';

function useValidRole(): Role | null {
  const session = useOJTeaStore(s => s.session);
  const valid = useOJTeaStore(s => s.session.role === 'student'
    ? s.interns.some(i => i.id === s.session.userId)
    : s.session.role === 'supervisor' && s.supervisors.some(i => i.id === s.session.userId));
  return valid ? session.role : null;
}
function HomeRedirect() {
  const role = useValidRole();
  return <Navigate replace to={role ? `/${role}/dashboard` : '/signin'} />;
}
function RequireAuth() {
  return useValidRole() ? <Outlet /> : <Navigate to="/signin" replace />;
}
function RequireRole({ role }: { role: Role }) {
  const active = useValidRole();
  if (!active) return <Navigate to="/signin" replace />;
  return active === role ? <AppShell role={role} /> : <Navigate to={`/${active}/dashboard`} replace />;
}
function SignInRoute() {
  const role = useValidRole();
  return role ? <Navigate to={`/${role}/dashboard`} replace /> : <SignInPage />;
}
export default function App() {
  return <BrowserRouter><ToastProvider><Routes>
    <Route path="/" element={<HomeRedirect />} />
    <Route path="/signin" element={<SignInRoute />} />
    <Route element={<RequireAuth />}>
      <Route path="/student" element={<RequireRole role="student" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="attendance" element={<StudentAttendance />} />
        <Route path="journals" element={<StudentJournals />} />
        <Route path="tasks" element={<StudentTasks />} />
        <Route path="tasks/:id" element={<StudentTaskDetail />} />
        <Route path="requirements" element={<StudentRequirements />} />
        <Route path="evaluation" element={<StudentEvaluation />} />
        <Route path="records" element={<StudentRecords />} />
        <Route path="notifications" element={<StudentNotifications />} />
      </Route>
      <Route path="/supervisor" element={<RequireRole role="supervisor" />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<SupervisorDashboard />} />
        <Route path="interns" element={<Interns />} />
        <Route path="interns/:id" element={<InternDetail />} />
        <Route path="attendance" element={<AttendanceReview />} />
        <Route path="journals" element={<JournalReview />} />
        <Route path="tasks" element={<SupervisorTasks />} />
        <Route path="tasks/new" element={<NewTask />} />
        <Route path="tasks/:id" element={<SupervisorTaskDetail />} />
        <Route path="requirements" element={<SupervisorRequirements />} />
        <Route path="evaluation" element={<SupervisorEvaluation />} />
        <Route path="evaluation/:internId" element={<EvaluationForm />} />
        <Route path="records" element={<SupervisorRecords />} />
        <Route path="notifications" element={<SupervisorNotifications />} />
      </Route>
      <Route path="/records/:id/print" element={<RecordPrint />} />
    </Route>
    <Route path="*" element={<NotFound />} />
  </Routes></ToastProvider></BrowserRouter>;
}
