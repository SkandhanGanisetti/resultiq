import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './hooks/useAuth.js';
import { homePathForRole } from './utils/roles.js';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import AdminLayout from './components/layout/AdminLayout.jsx';
import StudentLayout from './components/layout/StudentLayout.jsx';
import PagePlaceholder from './components/PagePlaceholder.jsx';
import Login from './pages/auth/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import Unauthorized from './pages/Unauthorized.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import Departments from './pages/admin/Departments.jsx';
import ExamForm from './pages/admin/ExamForm.jsx';
import Exams from './pages/admin/Exams.jsx';
import StudentForm from './pages/admin/StudentForm.jsx';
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
          <Route
            path="marks"
            element={<PagePlaceholder title="Marks entry" description="Enter and update marks for each student and subject." />}
          />
          <Route
            path="reports"
            element={<PagePlaceholder title="Reports" description="Individual result reports and class-wise performance summaries, with PDF and CSV export." />}
          />
        </Route>
      </Route>

      {/* Student panel */}
      <Route element={<ProtectedRoute roles={['student']} />}>
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<Navigate to="results" replace />} />
          <Route
            path="results"
            element={<PagePlaceholder title="My Results" description="Your marks, percentage, grade and pass or fail status for each exam." />}
          />
          <Route
            path="performance"
            element={<PagePlaceholder title="Performance" description="Charts of your subject-wise marks and progress across exams." />}
          />
          <Route
            path="profile"
            element={<PagePlaceholder title="Profile" description="Your student details." />}
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
