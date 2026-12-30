import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from '../components/common/Logo';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';

export default function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const dashboardPath = user?.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';

  const navLinks = [
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Categories', href: '#categories' },
    { label: 'Campus Life', href: '#for-admins' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="sticky top-0 z-30 bg-indigo-900/95 backdrop-blur-md border-b border-indigo-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo to="/" size="md" theme="dark" />
            <span className="hidden sm:inline-flex items-center rounded-md bg-indigo-800 border border-indigo-700 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
              University Portal
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-indigo-100 hover:text-white transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to={dashboardPath}>
                <Button variant="primary" size="sm">
                  Go to Portal
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-indigo-100 hover:text-white hover:bg-indigo-800"
                  >
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Student Sign Up
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden rounded-lg p-2 text-indigo-100 hover:bg-indigo-800 hover:text-white"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-indigo-800 bg-indigo-900 px-4 py-4 space-y-3">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1.5 text-sm font-medium text-indigo-100"
              >
                {link.label}
              </a>
            ))}
            <div className="pt-3 border-t border-indigo-800 flex gap-2.5">
              {isAuthenticated ? (
                <Link
                  to={dashboardPath}
                  className="flex-1"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Button variant="primary" className="w-full" size="sm">
                    Go to Portal
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" className="flex-1" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="secondary" className="w-full" size="sm">
                      Sign in
                    </Button>
                  </Link>
                  <Link to="/register" className="flex-1" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="primary" className="w-full" size="sm">
                      Sign Up
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-indigo-900 text-indigo-100 border-t border-indigo-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <Logo to="/" size="sm" theme="dark" subtitle />
            <p className="mt-3 text-xs text-indigo-200 max-w-sm leading-relaxed">
              The centralised university opportunity and campus engagement platform for students.
              External opportunities redirect directly to the original organiser&apos;s website.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-indigo-100">
            <Link to="/login" className="hover:text-sky-300 transition-colors">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-sky-300 transition-colors">
              Student Registration
            </Link>
          </div>
        </div>
        <div className="border-t border-indigo-800 py-4">
          <p className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-[11px] text-indigo-300">
            CampusConnect · College Opportunity &amp; Campus Engagement Portal
          </p>
        </div>
      </footer>
    </div>
  );
}
