import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ExternalLink,
  Bookmark,
  Megaphone,
  TicketCheck,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  Loader2,
  User,
  Building2,
  GraduationCap,
} from 'lucide-react';
import ModulePlaceholder from '../../components/common/ModulePlaceholder';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { Input, Select } from '../../components/common/FormField';
import { useAuth } from '../../context/AuthContext';
import { INTEREST_OPTIONS, YEARS_OF_STUDY } from '../../utils/constants';
import { cn } from '../../utils/cn';

export function OpportunityDetailsPage() {
  const { id } = useParams();
  return (
    <ModulePlaceholder
      title="Opportunity Details"
      subtitle={`Viewing opportunity structure for reference ID: ${id || 'preview'}`}
      phase="Phase 2"
      icon={ExternalLink}
      backTo="/student/opportunities"
      backLabel="Back to Opportunity Hub"
      emptyTitle="Detailed listing view ready for API data"
      emptyDescription="Displays full description, eligibility, mode, stipend/prize, verified source badge, deadline countdown, bookmark toggle, and direct external application URL redirect."
      plannedItems={[
        'External redirect button to original organiser website',
        'Last verified timestamp and source attribution',
        'One-click bookmark persistence',
        'Expired status warning banner when deadlines pass',
      ]}
    />
  );
}

export function EventDetailsPage() {
  const { id } = useParams();
  return (
    <ModulePlaceholder
      title="Event Details"
      subtitle={`Viewing campus event layout for reference ID: ${id || 'preview'}`}
      phase="Phase 3"
      icon={CalendarDays}
      backTo="/student/events"
      backLabel="Back to Events"
      emptyTitle="Event detail & registration view ready"
      emptyDescription="Shows event banner, organiser, date, start/end time, venue, registration deadline, seat availability, and duplicate-proof student RSVP."
      plannedItems={[
        'Full event overview and cover image',
        'Live remaining seats indicator',
        'One-click student registration',
        'Duplicate registration prevention',
      ]}
    />
  );
}

export function BookmarksPage() {
  return (
    <ModulePlaceholder
      title="My Bookmarks"
      subtitle="Opportunities you have saved to review and apply to later."
      phase="Phase 2"
      icon={Bookmark}
      backTo="/student/opportunities"
      backLabel="Browse Opportunities"
      emptyTitle="No bookmarked opportunities yet"
      emptyDescription="Once bookmarking is connected to MongoDB (unique per student & opportunity), saved internships, hackathons, and scholarships will appear here."
      plannedItems={[
        'Unique user + opportunity bookmark constraint',
        'Quick remove and deadline sorting',
        'Filter saved items by category or status',
        'Direct link to original organiser application page',
      ]}
    />
  );
}

export function RegistrationsPage() {
  return (
    <ModulePlaceholder
      title="My Registrations"
      subtitle="Track all campus events you have registered for."
      phase="Phase 3"
      icon={TicketCheck}
      backTo="/student/events"
      backLabel="Browse Events"
      emptyTitle="No event registrations yet"
      emptyDescription="After registering for campus events in Phase 3, confirmation details, schedules, and venues will be listed here."
      plannedItems={[
        'Upcoming vs past registered events',
        'Event venue, date, and timing summary',
        'Registration confirmation status',
        'Calendar-friendly date details',
      ]}
    />
  );
}

export function AnnouncementsPage() {
  return (
    <ModulePlaceholder
      title="Announcements"
      subtitle="Official updates, notices, and important deadlines from campus administrators."
      phase="Phase 3"
      icon={Megaphone}
      backTo="/student/dashboard"
      emptyTitle="No announcements published yet"
      emptyDescription="Prioritised campus announcements with publish and expiry windows will appear here once the Announcements module is active."
      plannedItems={[
        'Priority indicators (High / Normal / Low)',
        'Category filtering for notices',
        'Automatic hiding of expired announcements',
        'Clear publish date timestamps',
      ]}
    />
  );
}

const GRADUATION_YEARS = ['2026', '2027', '2028', '2029', '2030'];

export function StudentProfilePage() {
  const { user, updateProfile } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    college: '',
    course: '',
    branch: '',
    currentYearOfStudy: '',
    graduationYear: '',
    interests: [],
  });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        college: user.college || '',
        course: user.course || '',
        branch: user.branch || '',
        currentYearOfStudy: user.currentYearOfStudy || '',
        graduationYear: user.graduationYear ? String(user.graduationYear) : '',
        interests: Array.isArray(user.interests) ? user.interests : [],
      });
    }
  }, [user]);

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
    setStatus({ type: '', message: '' });
    setSaving(true);

    const result = await updateProfile({
      name: formData.name.trim(),
      college: formData.college.trim(),
      course: formData.course.trim(),
      branch: formData.branch.trim(),
      currentYearOfStudy: formData.currentYearOfStudy,
      graduationYear: formData.graduationYear ? Number(formData.graduationYear) : null,
      interests: formData.interests,
    });

    setSaving(false);

    if (!result.ok) {
      setStatus({ type: 'error', message: result.message });
      return;
    }

    setStatus({ type: 'success', message: result.message || 'Profile updated successfully.' });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Student Profile"
        subtitle="Update your academic details and opportunity interests."
        badge={
          <Badge variant="brand" dot>
            {user?.role || 'student'}
          </Badge>
        }
      />

      <Card padding="lg">
        {status.message && (
          <div
            role="alert"
            className={cn(
              'mb-5 rounded-xl border p-3.5 flex items-start gap-2.5 text-xs leading-relaxed',
              status.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            )}
          >
            {status.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>{status.message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              name="name"
              icon={User}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <Input
              label="Email Address"
              name="email"
              type="email"
              value={user?.email || ''}
              disabled
              helperText="Email cannot be changed here."
              className="opacity-80"
            />
          </div>

          <Input
            label="College / University"
            name="college"
            icon={Building2}
            value={formData.college}
            onChange={(e) => setFormData({ ...formData, college: e.target.value })}
            placeholder="e.g. National Institute of Technology"
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Course"
              name="course"
              icon={GraduationCap}
              value={formData.course}
              onChange={(e) => setFormData({ ...formData, course: e.target.value })}
              placeholder="e.g. B.Tech"
            />
            <Input
              label="Branch / Major"
              name="branch"
              value={formData.branch}
              onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
              placeholder="e.g. Computer Science"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Select
              label="Current Year of Study"
              name="currentYearOfStudy"
              placeholder="Select current year"
              options={YEARS_OF_STUDY}
              value={formData.currentYearOfStudy}
              onChange={(e) => setFormData({ ...formData, currentYearOfStudy: e.target.value })}
            />
            <Select
              label="Graduation Year"
              name="graduationYear"
              placeholder="Select graduation year"
              options={GRADUATION_YEARS}
              value={formData.graduationYear}
              onChange={(e) => setFormData({ ...formData, graduationYear: e.target.value })}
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

          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              disabled={saving}
              icon={saving ? Loader2 : undefined}
            >
              {saving ? 'Saving changes...' : 'Save Profile'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
