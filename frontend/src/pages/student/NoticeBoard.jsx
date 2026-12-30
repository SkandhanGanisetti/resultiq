import { useCallback, useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { getMyNotices } from '../../api/notices.js';
import { useNotices } from '../../hooks/useNotices.js';
import { getErrorMessage } from '../../utils/errors.js';
import { NOTICE_CATEGORIES } from '../../utils/notices.js';
import NoticeCard from '../../components/notices/NoticeCard.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';

export default function NoticeBoard() {
  const [notices, setNotices] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [category, setCategory] = useState('');
  const { markRead } = useNotices();

  useEffect(() => {
    let cancelled = false;
    setError('');
    getMyNotices()
      .then((result) => {
        if (cancelled) return;
        setNotices(result);
        // The "New" tags stay on this screen; the menu count clears now.
        markRead();
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey, markRead]);

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  // Only offer filters for categories that have a notice right now.
  const present = notices ? NOTICE_CATEGORIES.filter((item) => notices.some((n) => n.category === item.value)) : [];
  const visible = notices ? notices.filter((notice) => !category || notice.category === category) : [];

  const chipClass = (active) =>
    `rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
      active ? 'border-primary bg-primary-light text-primary' : 'border-line bg-surface text-muted hover:text-ink'
    }`;

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold">Notice board</h1>
      <p className="mt-1 text-sm text-muted">Announcements from your college about results, exams and dates.</p>

      {present.length > 1 && (
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter notices">
          <button type="button" aria-pressed={category === ''} onClick={() => setCategory('')} className={chipClass(category === '')}>
            All
          </button>
          {present.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={category === item.value}
              onClick={() => setCategory(item.value)}
              className={chipClass(category === item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      <div className="mt-5">
        {error && (
          <div className="space-y-3">
            <Alert>{error}</Alert>
            <Button variant="secondary" onClick={retry}>
              Try again
            </Button>
          </div>
        )}

        {!error && !notices && (
          <div className="space-y-3" aria-label="Loading notices">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-32 w-full" />
            ))}
          </div>
        )}

        {!error && notices && notices.length === 0 && (
          <EmptyState
            icon={Megaphone}
            title="No notices right now"
            description="When your college posts an announcement, it will appear here."
          />
        )}

        {!error && visible.length > 0 && (
          <div className="space-y-3">
            {visible.map((notice) => (
              <NoticeCard key={notice.id} notice={notice} isNew={notice.isNew} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
