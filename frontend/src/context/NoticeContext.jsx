import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getUnreadCount, markNoticesRead } from '../api/notices.js';

export const NoticeContext = createContext(null);

const REFRESH_MS = 60 * 1000;

// Keeps the unread notice count for the student panel.
export function NoticeProvider({ children }) {
  const [unread, setUnread] = useState(0);
  // Bumped on every markRead, so a count request that started earlier cannot undo it.
  const readVersion = useRef(0);

  const refresh = useCallback(async () => {
    const startedAt = readVersion.current;
    try {
      const count = await getUnreadCount();
      if (startedAt === readVersion.current) setUnread(count);
    } catch {
      // the badge is optional, so a failed check is ignored
    }
  }, []);

  const markRead = useCallback(async () => {
    readVersion.current += 1;
    setUnread(0);
    try {
      await markNoticesRead();
    } catch {
      refresh();
    }
  }, [refresh]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  const value = useMemo(() => ({ unread, refresh, markRead }), [unread, refresh, markRead]);

  return <NoticeContext.Provider value={value}>{children}</NoticeContext.Provider>;
}
