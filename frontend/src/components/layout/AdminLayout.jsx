import { ChartColumn, ClipboardList, FilePenLine, LayoutDashboard, Megaphone, Users } from 'lucide-react';
import AppShell from './AppShell.jsx';

const items = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/exams', label: 'Exams', icon: ClipboardList },
  { to: '/admin/marks', label: 'Marks', icon: FilePenLine },
  { to: '/admin/reports', label: 'Reports', icon: ChartColumn },
  { to: '/admin/notices', label: 'Notices', icon: Megaphone },
];

export default function AdminLayout() {
  return <AppShell items={items} panelName="Admin panel" />;
}
