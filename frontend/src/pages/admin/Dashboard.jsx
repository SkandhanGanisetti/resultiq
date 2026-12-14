import { useEffect, useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { getMe } from '../../api/auth.js';
import { getErrorMessage } from '../../utils/errors.js';
import Alert from '../../components/ui/Alert.jsx';

// For now this page only proves the frontend talks to the secured backend.
// The real dashboard (statistics and charts) is built in a later phase.
export default function Dashboard() {
  const [me, setMe] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getMe()
      .then(setMe)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-1 text-sm text-muted">Overview of examinations and student performance.</p>

      <div className="mt-6 max-w-xl rounded-xl border border-line bg-surface p-6">
        {error && <Alert>{error}</Alert>}
        {!error && !me && <p className="text-sm text-muted">Checking connection to the API...</p>}
        {me && (
          <div className="flex items-start gap-3">
            <CircleCheck className="mt-0.5 h-5 w-5 text-success" aria-hidden="true" />
            <div>
              <p className="text-sm font-medium">Connected to the secured API</p>
              <p className="mt-1 text-sm text-muted">
                Signed in as <span className="font-medium text-ink">{me.fullName}</span> ({me.username}), role{' '}
                <span className="font-medium capitalize text-ink">{me.role}</span>.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
