import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Building2, GraduationCap, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import { Input, Select } from '../../components/common/FormField';
import Badge from '../../components/common/Badge';
import { INTEREST_OPTIONS } from '../../utils/constants';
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

    setSubmitting(true);

    const result = await register({
      name: formData.fullName.trim(),
      email: formData.email.trim(),
      password: formData.password,
      college: formData.college.trim(),
      course: formData.course.trim(),
      branch: formData.branch.trim(),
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
    <div className="min-h-screen bg-surface-canvas flex flex-col">
      <div className="p-5 sm:px-8 flex items-center justify-between">
        <Logo to="/" size="md" />
        <Link to="/" className="text-xs font-semibold text-slate-600 hover:text-brand-700">
          Back to home
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 pb-14 pt-4">
        <div className="w-full max-w-2xl space-y-6">
          <div className="text-center">
            <Badge variant="brand" dot>
              Student Account
            </Badge>
            <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Create your CampusConnect profile
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Personalise your opportunity discovery across internships, hackathons, scholarships,
              and campus events.
            </p>
          </div>

          <div className="cc-card p-6 sm:p-8 space-y-6">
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
                  placeholder="e.g. National Institute of Technology"
                  value={formData.college}
                  onChange={(e) => setFormData({ ...formData, college: e.target.value })}
                  required
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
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
                <Select
                  label="Graduation Year"
                  name="graduationYear"
                  placeholder="Select year"
                  options={GRADUATION_YEARS}
                  value={formData.graduationYear}
                  onChange={(e) => setFormData({ ...formData, graduationYear: e.target.value })}
                  required
                />
              </div>

              {/* Areas of interest selector */}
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
                            ? 'bg-brand-600 text-white border-brand-600 shadow-soft'
                            : 'bg-white text-slate-600 border-surface-border hover:border-slate-300 hover:bg-slate-50'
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
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
