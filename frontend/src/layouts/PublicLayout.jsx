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
    { label: 'How it works', href: '#how-it-works' },
    { label: 'Categories', href: '#categories' },
    { label: 'For Admins', href: '#for-admins' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Logo to="/" size="md" />

          <nav className="hidden md:flex items-center gap-7">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/student/dashboard"
              className="text-sm font-medium text-slate-600 hover:text-brand-700 transition-colors"
            >
              Student Preview
            </Link>
            <Link
              to="/admin/dashboard"
              className="text-sm font-medium text-slate-600 hover:text-brand-700 transition-colors"
            >
              Admin Preview
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to={dashboardPath}>
                <Button variant="primary" size="sm">
                  Go to Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-surface-border bg-white px-4 py-4 space-y-3">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1.5 text-sm font-medium text-slate-700"
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/student/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm font-medium text-slate-700"
            >
              Student Preview
            </Link>
            <Link
              to="/admin/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm font-medium text-slate-700"
            >
              Admin Preview
            </Link>
            <div className="pt-3 border-t border-surface-border flex gap-2.5">
              <Link to="/login" className="flex-1" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="secondary" className="w-full" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link to="/register" className="flex-1" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="primary" className="w-full" size="sm">
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-surface-border bg-surface-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <Logo to="/" size="sm" subtitle />
            <p className="mt-3 text-xs text-slate-500 max-w-sm">
              A centralised college opportunity discovery and campus engagement platform.
              External applications redirect to the original organiser&apos;s website.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
            <Link to="/login" className="hover:text-brand-700">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-brand-700">
              Student Registration
            </Link>
            <Link to="/student/dashboard" className="hover:text-brand-700">
              Student Workspace
            </Link>
            <Link to="/admin/dashboard" className="hover:text-brand-700">
              Admin Console
            </Link>
          </div>
        </div>
        <div className="border-t border-surface-border py-4">
          <p className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-[11px] text-slate-400">
            CampusConnect · Phase 1 Foundation Build
          </p>
        </div>
      </footer>
    </div>
  );
}
