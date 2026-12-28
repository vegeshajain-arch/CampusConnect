import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Loader2, Save } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Input, Select, Textarea } from '../../components/common/FormField';
import opportunityService from '../../services/opportunityService';
import { getErrorMessage } from '../../services/api';
import { OPPORTUNITY_CATEGORIES, OPPORTUNITY_MODES } from '../../utils/constants';
import { isSafeExternalUrl, toDateInputValue } from '../../utils/dateUtils';

const EMPTY_FORM = {
  title: '',
  organisation: '',
  description: '',
  category: 'Internships',
  location: 'Remote',
  mode: 'Online',
  stipendOrPrize: '',
  deadline: '',
  applicationUrl: '',
  sourceName: 'CampusConnect Admin',
  externalId: '',
  status: 'Active',
};

export default function OpportunityFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditing) return;

    const loadOpportunity = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await opportunityService.getById(id);
        const opp = response.opportunity;
        setFormData({
          title: opp.title || '',
          organisation: opp.organisation || '',
          description: opp.description || '',
          category: opp.category || 'Internships',
          location: opp.location || 'Remote',
          mode: opp.mode || 'Online',
          stipendOrPrize: opp.stipendOrPrize || '',
          deadline: toDateInputValue(opp.deadline),
          applicationUrl: opp.applicationUrl || '',
          sourceName: opp.sourceName || 'CampusConnect Admin',
          externalId: opp.externalId || '',
          status: opp.status || 'Active',
        });
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load opportunity details.'));
      } finally {
        setLoading(false);
      }
    };

    loadOpportunity();
  }, [id, isEditing]);

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isSafeExternalUrl(formData.applicationUrl.trim())) {
      setError('Application URL must start with http:// or https://.');
      return;
    }

    setSubmitting(true);

    const payload = {
      title: formData.title.trim(),
      organisation: formData.organisation.trim(),
      description: formData.description.trim(),
      category: formData.category,
      location: formData.location.trim() || 'Remote',
      mode: formData.mode,
      stipendOrPrize: formData.stipendOrPrize.trim(),
      deadline: formData.deadline ? `${formData.deadline}T23:59:59.000Z` : '',
      applicationUrl: formData.applicationUrl.trim(),
      sourceName: formData.sourceName.trim() || 'CampusConnect Admin',
      externalId: formData.externalId.trim() || null,
      status: formData.status,
    };

    try {
      if (isEditing) {
        await opportunityService.update(id, payload);
      } else {
        await opportunityService.create(payload);
      }
      navigate('/admin/opportunities', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save opportunity.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="cc-card py-20 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        <p className="text-sm text-slate-500">Loading opportunity...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        to="/admin/opportunities"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Opportunities
      </Link>

      <PageHeader
        title={isEditing ? 'Edit Opportunity' : 'Add Opportunity'}
        subtitle={
          isEditing
            ? 'Update opportunity details, deadline, or status.'
            : 'Publish a verified opportunity to the student Opportunity Hub.'
        }
      />

      <Card padding="lg">
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-800 leading-relaxed"
          >
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Opportunity Title"
              name="title"
              placeholder="e.g. Summer Software Engineering Internship"
              value={formData.title}
              onChange={handleChange('title')}
              required
            />
            <Input
              label="Organisation"
              name="organisation"
              placeholder="e.g. Acme Labs"
              value={formData.organisation}
              onChange={handleChange('organisation')}
              required
            />
          </div>

          <Textarea
            label="Description"
            name="description"
            rows={5}
            placeholder="Describe eligibility, role expectations, perks, and key dates..."
            value={formData.description}
            onChange={handleChange('description')}
            required
          />

          <div className="grid sm:grid-cols-3 gap-4">
            <Select
              label="Category"
              name="category"
              options={OPPORTUNITY_CATEGORIES}
              value={formData.category}
              onChange={handleChange('category')}
              required
            />
            <Select
              label="Mode"
              name="mode"
              options={OPPORTUNITY_MODES}
              value={formData.mode}
              onChange={handleChange('mode')}
              required
            />
            <Input
              label="Location"
              name="location"
              placeholder="e.g. Remote / Bengaluru"
              value={formData.location}
              onChange={handleChange('location')}
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <Input
              label="Application Deadline"
              name="deadline"
              type="date"
              value={formData.deadline}
              onChange={handleChange('deadline')}
              required
            />
            <Input
              label="Stipend / Prize"
              name="stipendOrPrize"
              placeholder="e.g. ₹25,000/month or $1,000"
              value={formData.stipendOrPrize}
              onChange={handleChange('stipendOrPrize')}
            />
            <Select
              label="Status"
              name="status"
              options={['Active', 'Expired']}
              value={formData.status}
              onChange={handleChange('status')}
              required
            />
          </div>

          <Input
            label="Original Application URL"
            name="applicationUrl"
            type="url"
            placeholder="https://organiser.example.com/apply"
            value={formData.applicationUrl}
            onChange={handleChange('applicationUrl')}
            helperText="Students are redirected safely to this URL in a new tab."
            required
          />

          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-surface-border">
            <Input
              label="Source Name"
              name="sourceName"
              placeholder="CampusConnect Admin"
              value={formData.sourceName}
              onChange={handleChange('sourceName')}
            />
            <Input
              label="External ID (Optional)"
              name="externalId"
              placeholder="Leave blank for manually added items"
              value={formData.externalId}
              onChange={handleChange('externalId')}
              helperText="Prevents duplicate imports when sourceName + externalId match."
            />
          </div>

          <div className="pt-3 flex flex-wrap items-center justify-end gap-3">
            <Link to="/admin/opportunities">
              <Button variant="secondary" type="button">
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={submitting}
              icon={submitting ? Loader2 : Save}
            >
              {submitting
                ? 'Saving...'
                : isEditing
                ? 'Update Opportunity'
                : 'Publish Opportunity'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
