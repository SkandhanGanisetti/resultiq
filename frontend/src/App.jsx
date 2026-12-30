import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './hooks/useAuth.js';
import { homePathForRole } from './utils/roles.js';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import AdminLayout from './components/layout/AdminLayout.jsx';
import StudentLayout from './components/layout/StudentLayout.jsx';
import Login from './pages/auth/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import Unauthorized from './pages/Unauthorized.jsx';
import Skeleton from './components/ui/Skeleton.jsx';

// Pages are loaded when first visited, so the first screen downloads less code.
const NoticeBoard = lazy(() => import('./pages/student/NoticeBoard.jsx'));
const MyResults = lazy(() => import('./pages/student/MyResults.jsx'));
const Performance = lazy(() => import('./pages/student/Performance.jsx'));
const Profile = lazy(() => import('./pages/student/Profile.jsx'));
const ClassSummary = lazy(() => import('./pages/admin/ClassSummary.jsx'));
const Notices = lazy(() => import('./pages/admin/Notices.jsx'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const Departments = lazy(() => import('./pages/admin/Departments.jsx'));
const ExamForm = lazy(() => import('./pages/admin/ExamForm.jsx'));
const Exams = lazy(() => import('./pages/admin/Exams.jsx'));
const MarksEntry = lazy(() => import('./pages/admin/MarksEntry.jsx'));
const StudentForm = lazy(() => import('./pages/admin/StudentForm.jsx'));
const StudentResult = lazy(() => import('./pages/admin/StudentResult.jsx'));
const Students = lazy(() => import('./pages/admin/Students.jsx'));
const Subjects = lazy(() => import('./pages/admin/Subjects.jsx'));

export default function App() {
  const { isAuthenticated, user } = useAuth();

  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route
          path="/"
          element={<Navigate to={isAuthenticated ? homePathForRole(user.role) : '/login'} replace />}
        />
        <Route path="/login" element={<Login />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Admin panel */}
        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="students">
              <Route index element={<Students />} />
              <Route path="new" element={<StudentForm />} />
              <Route path=":id/edit" element={<StudentForm />} />
              <Route path="departments" element={<Departments />} />
            </Route>
            <Route path="exams">
              <Route index element={<Exams />} />
              <Route path="new" element={<ExamForm />} />
              <Route path=":id/edit" element={<ExamForm />} />
              <Route path="subjects" element={<Subjects />} />
            </Route>
            <Route path="marks" element={<MarksEntry />} />
            <Route path="notices" element={<Notices />} />
            <Route path="reports">
              <Route index element={<ClassSummary />} />
              <Route path="student/:studentId" element={<StudentResult />} />
            </Route>
          </Route>
        </Route>

        {/* Student panel */}
        <Route element={<ProtectedRoute roles={['student']} />}>
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<Navigate to="results" replace />} />
            <Route path="results" element={<MyResults />} />
            <Route path="notices" element={<NoticeBoard />} />
            <Route path="performance" element={<Performance />} />
            <Route path="profile" element={<Profile />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

function PageLoading() {
  return (
    <div className="p-6" role="status" aria-label="Loading page">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mt-4 h-64 w-full" />
    </div>
  );
}
