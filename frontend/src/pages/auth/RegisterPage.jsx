import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  Building2,
  GraduationCap,
  AlertCircle,
  ArrowRight,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import { Input, Select } from '../../components/common/FormField';
import { INTEREST_OPTIONS, YEARS_OF_STUDY } from '../../utils/constants';
import { cn } from '../../utils/cn';
import { useAuth } from '../../context/AuthContext';

const GRADUATION_YEARS = ['2026', '2027', '2028', '2029', '2030'];

export default function RegisterPage() {
  const { register, isAuthenticated, user, loading } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    college: '',
    course: '',
    branch: '',
    currentYearOfStudy: '',
    graduationYear: '',
    interests: [],
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isAuthenticated) {
    const target = user?.role === 'admin' ? '/admin/dashboard' : '/student/dashboard';
    return <Navigate to={target} replace />;
  }

  const toggleInterest = (interest) => {
    setFormData((prev) => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter((item) => item !== interest)
        : [...prev.interests, interest],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (!YEARS_OF_STUDY.includes(formData.currentYearOfStudy)) {
      setError('Please select your current year of study.');
      return;
    }

    setSubmitting(true);

    const result = await register({
      name: formData.fullName.trim(),
      email: formData.email.trim(),
      password: formData.password,
      college: formData.college.trim(),
      course: formData.course.trim(),
      branch: formData.branch.trim(),
      currentYearOfStudy: formData.currentYearOfStudy,
      graduationYear: formData.graduationYear ? Number(formData.graduationYear) : null,
      interests: formData.interests,
    });

    setSubmitting(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    navigate('/student/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-surface-canvas">
      {/* Left Navy Identity Panel */}
      <aside className="hidden lg:flex lg:col-span-4 bg-indigo-900 text-white relative overflow-hidden flex-col justify-between p-10">
        <div className="absolute inset-0 campus-grid-bg opacity-50 pointer-events-none" />
        <div className="absolute top-1/3 -right-20 h-64 w-64 rounded-full bg-sky-500/15 blur-3xl pointer-events-none" />

        <div className="relative">
          <Logo to="/" size="lg" theme="dark" subtitle />
        </div>

        <div className="relative space-y-5">
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight">
            Build your academic opportunity profile.
          </h2>
          <p className="text-sm text-indigo-100 leading-relaxed">
            Tell us your current year of study, graduation cohort, and interests so CampusConnect
            keeps the right deadlines front and centre.
          </p>
          <ul className="space-y-2.5 text-sm text-indigo-100">
            {[
              'Track Current Year & Graduation Year separately',
              'Bookmark opportunities before deadlines close',
              'Register for campus workshops in one click',
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-indigo-300">
          Public registration creates Student accounts only.
        </p>
      </aside>

      {/* Right Form Panel */}
      <div className="lg:col-span-8 flex flex-col">
        <div className="p-5 sm:px-8 flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Logo to="/" size="md" />
          </div>
          <Link to="/" className="text-xs font-semibold text-slate-700 hover:text-violet-700">
            ← Back to home
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center px-4 pb-12 pt-2">
          <div className="w-full max-w-2xl space-y-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-charcoal">
                Create your Student Account
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Join CampusConnect to explore verified opportunities and campus events.
              </p>
            </div>

            <div className="cc-card p-6 sm:p-8 space-y-5">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 flex items-start gap-2.5 text-xs text-rose-800 leading-relaxed"
                >
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    name="fullName"
                    icon={User}
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    required
                  />
                  <Input
                    label="College Email"
                    name="email"
                    type="email"
                    icon={Mail}
                    placeholder="you@college.edu"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <Input
                    label="Password"
                    name="password"
                    type="password"
                    icon={Lock}
                    placeholder="Minimum 8 characters"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                  />
                  <Input
                    label="College / University"
                    name="college"
                    icon={Building2}
                    placeholder="e.g. Your College or University"
                    value={formData.college}
                    onChange={(e) => setFormData({ ...formData, college: e.target.value })}
                    required
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <Input
                    label="Course"
                    name="course"
                    icon={GraduationCap}
                    placeholder="e.g. B.Tech"
                    value={formData.course}
                    onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                    required
                  />
                  <Input
                    label="Branch / Major"
                    name="branch"
                    placeholder="e.g. Computer Science"
                    value={formData.branch}
                    onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                    required
                  />
                </div>

                {/* Distinct Current Year of Study & Graduation Year fields */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <Select
                    label="Current Year of Study"
                    name="currentYearOfStudy"
                    placeholder="Select current year"
                    options={YEARS_OF_STUDY}
                    value={formData.currentYearOfStudy}
                    onChange={(e) =>
                      setFormData({ ...formData, currentYearOfStudy: e.target.value })
                    }
                    required
                  />
                  <Select
                    label="Graduation Year"
                    name="graduationYear"
                    placeholder="Select graduation year"
                    options={GRADUATION_YEARS}
                    value={formData.graduationYear}
                    onChange={(e) => setFormData({ ...formData, graduationYear: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <label className="cc-label">
                    Areas of Interest{' '}
                    <span className="font-normal text-slate-400">
                      ({formData.interests.length} selected)
                    </span>
                  </label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {INTEREST_OPTIONS.map((interest) => {
                      const selected = formData.interests.includes(interest);
                      return (
                        <button
                          key={interest}
                          type="button"
                          onClick={() => toggleInterest(interest)}
                          className={cn(
                            'rounded-full px-3 py-1.5 text-xs font-medium border transition-all',
                            selected
                              ? 'bg-indigo-800 text-white border-indigo-800'
                              : 'bg-white text-slate-600 border-surface-border hover:border-sky-400 hover:text-charcoal'
                          )}
                        >
                          {interest}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={submitting}
                  icon={submitting ? Loader2 : undefined}
                  iconRight={!submitting ? ArrowRight : undefined}
                >
                  {submitting ? 'Creating account...' : 'Create Student Account'}
                </Button>
              </form>
            </div>

            <p className="text-center text-sm text-slate-600">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-violet-700 hover:text-violet-800">
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
