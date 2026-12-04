import { Building2, FilePlus2, Grid3X3, LayoutDashboard, MessagesSquare, UserCog } from 'lucide-react';
import SidebarLayout from '../../components/SidebarLayout';

const exhibitorNav = [
  { to: '/exhibitor', label: 'Portal Overview', icon: LayoutDashboard, end: true },
  { to: '/exhibitor/apply', label: 'Apply for Expo', icon: FilePlus2 },
  { to: '/exhibitor/booths', label: 'Floor Plan & Booths', icon: Grid3X3 },
  { to: '/exhibitor/profile', label: 'Company Profile', icon: UserCog },
  { to: '/exhibitor/messages', label: 'Messages', icon: MessagesSquare },
  { to: '/expos', label: 'Browse Expos', icon: Building2 },
];

export default function ExhibitorLayout({ children }) {
  return (
    <SidebarLayout title="Exhibitor Portal" subtitle="Showcase & Booth Operations" navItems={exhibitorNav}>
      {children}
    </SidebarLayout>
  );
}
