import { useContext } from 'react';
import { NoticeContext } from '../context/NoticeContext.jsx';

const fallback = { unread: 0, refresh: () => {}, markRead: () => {} };

// Safe to call outside the provider (the count is just 0).
export function useNotices() {
  return useContext(NoticeContext) || fallback;
}
