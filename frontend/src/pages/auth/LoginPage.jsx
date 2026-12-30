import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  ShieldCheck,
  GraduationCap,
  AlertCircle,
  ArrowRight,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import { Input } from '../../components/common/FormField';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const { login, isAuthenticated, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [roleTab, setRoleTab] = useState('student');
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isAuthenticated) {
    const target = user?.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const result = await login({
      email: formData.email.trim(),
      password: formData.password,
    });

    setSubmitting(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    const fromPath = location.state?.from?.pathname;
    const defaultDestination =
      result.user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';

    if (fromPath) {
      const isAllowedFrom =
        (result.user.role === 'admin' && fromPath.startsWith('/admin')) ||
        (result.user.role === 'student' && fromPath.startsWith('/student'));
      navigate(isAllowedFrom ? fromPath : defaultDestination, { replace: true });
      return;
    }

    navigate(defaultDestination, { replace: true });
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-surface-canvas">
      {/* Left Navy University Identity Panel */}
      <aside className="hidden lg:flex lg:col-span-5 bg-indigo-900 text-white relative overflow-hidden flex-col justify-between p-10">
        <div className="absolute inset-0 campus-grid-bg opacity-50 pointer-events-none" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-sky-500/15 blur-3xl pointer-events-none" />

        <div className="relative">
          <Logo to="/" size="lg" theme="dark" subtitle />
        </div>

        <div className="relative space-y-6">
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight">
            Your gateway to campus workshops, internships &amp; competitions.
          </h2>
          <ul className="space-y-3 text-sm text-indigo-100">
            {[
              'Internships, scholarships, hackathons & coding contests',
              'Campus-hosted workshops integrated into Opportunity Hub',
              'Instant campus event registration & announcements',
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-indigo-300">
          CampusConnect · College Opportunity &amp; Community Portal
        </p>
      </aside>

      {/* Right Sign-In Form */}
      <div className="lg:col-span-7 flex flex-col">
        <div className="p-5 sm:px-8 flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Logo to="/" size="md" />
          </div>
          <Link to="/" className="text-xs font-semibold text-slate-700 hover:text-violet-700">
            ← Back to home
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center px-4 pb-12 pt-4">
          <div className="w-full max-w-md space-y-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-charcoal">
                Sign in to CampusConnect
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Access your opportunities, events, bookmarks, and announcements.
              </p>
            </div>

            <div className="cc-card p-6 sm:p-7 space-y-5">
              {/* Role selector */}
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-canvas p-1 border border-surface-border">
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('student');
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition-all ${
                    roleTab === 'student'
                      ? 'bg-indigo-900 text-white shadow-card'
                      : 'text-slate-600 hover:text-charcoal'
                  }`}
                >
                  <GraduationCap className="h-4 w-4" />
                  Student Portal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('admin');
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition-all ${
                    roleTab === 'admin'
                      ? 'bg-indigo-900 text-white shadow-card'
                      : 'text-slate-600 hover:text-charcoal'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Console
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 flex items-start gap-2.5 text-xs text-rose-800 leading-relaxed"
                >
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label="Email Address"
                  name="email"
                  type="email"
                  icon={Mail}
                  placeholder={roleTab === 'admin' ? 'admin@college.edu' : 'you@college.edu'}
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />

                <Input
                  label="Password"
                  name="password"
                  type="password"
                  icon={Lock}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />

                <Button
                  type="submit"
                  variant={roleTab === 'admin' ? 'navy' : 'primary'}
                  className="w-full"
                  size="lg"
                  disabled={submitting}
                  icon={submitting ? Loader2 : undefined}
                  iconRight={!submitting ? ArrowRight : undefined}
                >
                  {submitting
                    ? 'Signing in...'
                    : `Sign in as ${roleTab === 'admin' ? 'Admin' : 'Student'}`}
                </Button>
              </form>

              <p className="pt-3 border-t border-surface-border text-center text-[11px] text-slate-500">
                {roleTab === 'admin'
                  ? 'Admin accounts are provisioned securely by CampusConnect.'
                  : 'Protected with role-based JWT authentication.'}
              </p>
            </div>

            <p className="text-center text-sm text-slate-600">
              New student?{' '}
              <Link to="/register" className="font-semibold text-violet-700 hover:text-violet-800">
                Create your account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
