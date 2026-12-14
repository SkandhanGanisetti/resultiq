import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-5xl font-semibold text-primary">404</p>
      <h1 className="mt-3 text-xl font-semibold">Page not found</h1>
      <p className="mt-1.5 text-sm text-muted">The page you are looking for does not exist.</p>
      <Link to="/" className="mt-6 text-sm font-medium text-primary hover:underline">
        Go to home
      </Link>
    </div>
  );
}
