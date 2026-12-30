import { Bell, GraduationCap, TrendingUp, User } from 'lucide-react';
import { NoticeProvider } from '../../context/NoticeContext.jsx';
import { useNotices } from '../../hooks/useNotices.js';
import AppShell from './AppShell.jsx';

function StudentShell() {
  const { unread } = useNotices();

  const items = [
    { to: '/student/results', label: 'My Results', icon: GraduationCap },
    { to: '/student/notices', label: 'Notices', icon: Bell, badge: unread },
    { to: '/student/performance', label: 'Performance', icon: TrendingUp },
    { to: '/student/profile', label: 'Profile', icon: User },
  ];

  return <AppShell items={items} panelName="Student panel" />;
}

export default function StudentLayout() {
  return (
    <NoticeProvider>
      <StudentShell />
    </NoticeProvider>
  );
}
