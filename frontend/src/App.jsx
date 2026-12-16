import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './hooks/useAuth.js';
import { homePathForRole } from './utils/roles.js';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import AdminLayout from './components/layout/AdminLayout.jsx';
import StudentLayout from './components/layout/StudentLayout.jsx';
import Login from './pages/auth/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import Unauthorized from './pages/Unauthorized.jsx';
import MyResults from './pages/student/MyResults.jsx';
import Performance from './pages/student/Performance.jsx';
import Profile from './pages/student/Profile.jsx';
import ClassSummary from './pages/admin/ClassSummary.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import Departments from './pages/admin/Departments.jsx';
import ExamForm from './pages/admin/ExamForm.jsx';
import Exams from './pages/admin/Exams.jsx';
import MarksEntry from './pages/admin/MarksEntry.jsx';
import StudentForm from './pages/admin/StudentForm.jsx';
import StudentResult from './pages/admin/StudentResult.jsx';
import Students from './pages/admin/Students.jsx';
import Subjects from './pages/admin/Subjects.jsx';

export default function App() {
  const { isAuthenticated, user } = useAuth();

  return (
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
          <Route path="performance" element={<Performance />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
