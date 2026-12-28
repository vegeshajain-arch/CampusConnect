import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  CalendarDays,
  Users,
  Megaphone,
  RefreshCw,
} from 'lucide-react';
import Sidebar from '../components/layout/Sidebar';
import Navbar from '../components/layout/Navbar';
import Badge from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { label: 'Admin Dashboard', to: '/admin/dashboard', icon: LayoutDashboard, end: true },
    ],
  },
  {
    label: 'Management',
    items: [
      { label: 'Opportunities', to: '/admin/opportunities', icon: Briefcase },
      { label: 'College Events', to: '/admin/events', icon: CalendarDays },
      { label: 'Event Registrations', to: '/admin/registrations', icon: Users },
      { label: 'Announcements', to: '/admin/announcements', icon: Megaphone },
    ],
  },
  {
    label: 'Integrations',
    items: [
      { label: 'Data Source Status', to: '/admin/data-sources', icon: RefreshCw },
    ],
  },
];

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex bg-surface-canvas">
      <Sidebar
        navGroups={ADMIN_NAV_GROUPS}
        roleLabel="Admin Console"
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        footerAction={{ label: 'Sign out', onClick: handleLogout }}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          onMenuClick={() => setMobileOpen(true)}
          searchPlaceholder="Search records, events, registrations..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          notificationsTo="/admin/announcements"
          profileTo="/admin/dashboard"
          profileInitials={getInitials(user?.name)}
          profileName={user?.name || 'Administrator'}
          profileSub="Admin Console"
          statusBadge={
            <Badge variant="violet" dot className="hidden md:inline-flex">
              Admin Session
            </Badge>
          }
        />

        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <Outlet context={{ searchQuery }} />
        </main>
      </div>
    </div>
  );
}
