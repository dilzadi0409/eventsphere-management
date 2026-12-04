import {
  BarChart3,
  Calendar,
  ClipboardCheck,
  Clock,
  Grid3X3,
  LayoutDashboard,
  MessageSquare,
  MessagesSquare,
} from 'lucide-react';
import SidebarLayout from '../../components/SidebarLayout';

const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/expos', label: 'Manage Expos', icon: Calendar },
  { to: '/admin/floor-plan', label: 'Floor Plan & Booths', icon: Grid3X3 },
  { to: '/admin/exhibitors', label: 'Exhibitor Apps', icon: ClipboardCheck },
  { to: '/admin/schedule', label: 'Schedules', icon: Clock },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/messages', label: 'Messages', icon: MessagesSquare },
  { to: '/admin/feedback', label: 'Feedback', icon: MessageSquare },
];

export default function AdminLayout({ children }) {
  return (
    <SidebarLayout title="Organizer Console" subtitle="Admin & Event Operations" navItems={adminNav}>
      {children}
    </SidebarLayout>
  );
}
