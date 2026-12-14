import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { homePathForRole } from '../utils/roles.js';

export default function Unauthorized() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-5xl font-semibold text-danger">403</p>
      <h1 className="mt-3 text-xl font-semibold">You do not have access to this page</h1>
      <p className="mt-1.5 text-sm text-muted">Your account role is not allowed to open it.</p>
      <Link
        to={user ? homePathForRole(user.role) : '/login'}
        className="mt-6 text-sm font-medium text-primary hover:underline"
      >
        Back to my home page
      </Link>
    </div>
  );
}
