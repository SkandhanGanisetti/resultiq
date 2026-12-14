import { GraduationCap, TrendingUp, User } from 'lucide-react';
import AppShell from './AppShell.jsx';

const items = [
  { to: '/student/results', label: 'My Results', icon: GraduationCap },
  { to: '/student/performance', label: 'Performance', icon: TrendingUp },
  { to: '/student/profile', label: 'Profile', icon: User },
];

export default function StudentLayout() {
  return <AppShell items={items} panelName="Student panel" />;
}
