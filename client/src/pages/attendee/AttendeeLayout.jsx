import { Bookmark, Building2, Calendar, LayoutDashboard, MessagesSquare } from 'lucide-react';
import SidebarLayout from '../../components/SidebarLayout';

const attendeeNav = [
  { to: '/attendee', label: 'My Hub', icon: LayoutDashboard, end: true },
  { to: '/attendee/schedule', label: 'My Schedule & Bookmarks', icon: Bookmark },
  { to: '/attendee/exhibitors', label: 'Exhibitor Directory', icon: Building2 },
  { to: '/attendee/messages', label: 'Messages & Inquiries', icon: MessagesSquare },
  { to: '/expos', label: 'Browse Expos', icon: Calendar },
];

export default function AttendeeLayout({ children }) {
  return (
    <SidebarLayout title="Attendee Hub" subtitle="Sessions, Exhibitors & Floor Plans" navItems={attendeeNav}>
      {children}
    </SidebarLayout>
  );
}
