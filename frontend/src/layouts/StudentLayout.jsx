import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Bookmark,
  CalendarDays,
  TicketCheck,
  Megaphone,
  UserCircle2,
} from 'lucide-react';
import Sidebar from '../components/layout/Sidebar';
import Navbar from '../components/layout/Navbar';
import Badge from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';

const STUDENT_NAV_GROUPS = [
  {
    label: 'Discover',
    items: [
      { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard, end: true },
      { label: 'Opportunity Hub', to: '/student/opportunities', icon: Compass },
      { label: 'Campus Events', to: '/student/events', icon: CalendarDays },
      { label: 'Announcements', to: '/student/announcements', icon: Megaphone },
    ],
  },
  {
    label: 'My Activity',
    items: [
      { label: 'My Bookmarks', to: '/student/bookmarks', icon: Bookmark },
      { label: 'My Registrations', to: '/student/registrations', icon: TicketCheck },
      { label: 'My Profile', to: '/student/profile', icon: UserCircle2 },
    ],
  },
];

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export default function StudentLayout() {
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
        navGroups={STUDENT_NAV_GROUPS}
        roleLabel="Student Workspace"
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        footerAction={{ label: 'Sign out', onClick: handleLogout }}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          onMenuClick={() => setMobileOpen(true)}
          searchPlaceholder="Search internships, hackathons, events..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          notificationsTo="/student/announcements"
          profileTo="/student/profile"
          profileInitials={getInitials(user?.name)}
          profileName={user?.name || 'Student'}
          profileSub={user?.branch || user?.college || 'Student Account'}
          statusBadge={
            <Badge variant="success" dot className="hidden md:inline-flex">
              Signed In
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
