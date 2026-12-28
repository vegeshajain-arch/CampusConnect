import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, ShieldCheck, GraduationCap, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import { Input } from '../../components/common/FormField';
import Badge from '../../components/common/Badge';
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
    <div className="min-h-screen bg-surface-canvas flex flex-col">
      <div className="p-5 sm:px-8 flex items-center justify-between">
        <Logo to="/" size="md" />
        <Link to="/" className="text-xs font-semibold text-slate-600 hover:text-brand-700">
          Back to home
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 pb-12 pt-4">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <Badge variant="brand" dot>
              Welcome Back
            </Badge>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              Sign in to CampusConnect
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Access your opportunities, events, bookmarks, and announcements.
            </p>
          </div>

          <div className="cc-card p-6 sm:p-7 space-y-5">
            {/* Role Selector (login only — never public admin registration) */}
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-canvas p-1 border border-surface-border">
              <button
                type="button"
                onClick={() => {
                  setRoleTab('student');
                  setError('');
                }}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-all ${
                  roleTab === 'student'
                    ? 'bg-white text-brand-700 shadow-card'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <GraduationCap className="h-4 w-4" />
                Student
              </button>
              <button
                type="button"
                onClick={() => {
                  setRoleTab('admin');
                  setError('');
                }}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-all ${
                  roleTab === 'admin'
                    ? 'bg-white text-brand-700 shadow-card'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin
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

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  Remember me
                </label>
                <span className="text-slate-400">
                  {roleTab === 'admin' ? 'Seeded admin account' : 'Secure JWT sign-in'}
                </span>
              </div>

              <Button
                type="submit"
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

            <div className="pt-4 border-t border-surface-border text-center">
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {roleTab === 'admin'
                  ? 'Admin accounts are provisioned securely by CampusConnect administrators.'
                  : 'Access is protected by role-based authentication.'}
              </p>
            </div>
          </div>

          <p className="text-center text-sm text-slate-600">
            New student?{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
              Create your account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
