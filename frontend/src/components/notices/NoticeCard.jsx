import { Pin } from 'lucide-react';
import { categoryInfo } from '../../utils/notices.js';
import { formatDate, formatPostedDate } from '../../utils/formatters.js';
import Badge from '../ui/Badge.jsx';

// One notice. Admins pass `actions` (edit and delete buttons); students see it without.
export default function NoticeCard({ notice, actions, isNew = false }) {
  const category = categoryInfo(notice.category);

  return (
    <article className={`rounded-xl border border-line bg-surface p-5 ${notice.isExpired ? 'opacity-70' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={category.variant}>{category.label}</Badge>
          {notice.isPinned && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              Pinned
            </span>
          )}
          {notice.isExpired && <Badge variant="danger">Expired</Badge>}
          {isNew && <Badge variant="info">New</Badge>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>

      <h2 className="mt-3 break-words text-base font-semibold">{notice.title}</h2>
      <p className="mt-1.5 whitespace-pre-line break-words text-sm text-muted">{notice.message}</p>

      <p className="mt-4 text-xs text-muted">
        Posted {formatPostedDate(notice.createdAt)}
        {notice.expiresOn && (
          <>
            {' · '}
            {notice.isExpired ? 'Expired on' : 'Shown until'} {formatDate(notice.expiresOn)}
          </>
        )}
      </p>
    </article>
  );
}
