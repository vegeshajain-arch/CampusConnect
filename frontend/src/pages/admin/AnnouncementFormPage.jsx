import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Loader2, Save } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Input, Select, Textarea } from '../../components/common/FormField';
import announcementService from '../../services/announcementService';
import { getErrorMessage } from '../../services/api';
import { ANNOUNCEMENT_CATEGORIES, ANNOUNCEMENT_PRIORITIES } from '../../utils/constants';
import { toDateInputValue } from '../../utils/dateUtils';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'General',
  priority: 'Normal',
  expiryDate: '',
};

export default function AnnouncementFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditing) return;

    const loadAnnouncement = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await announcementService.getById(id);
        const item = response.announcement;
        setFormData({
          title: item.title || '',
          description: item.description || '',
          category: item.category || 'General',
          priority: item.priority || 'Normal',
          expiryDate: toDateInputValue(item.expiryDate),
        });
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load announcement.'));
      } finally {
        setLoading(false);
      }
    };

    loadAnnouncement();
  }, [id, isEditing]);

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category,
      priority: formData.priority,
      expiryDate: formData.expiryDate ? `${formData.expiryDate}T23:59:59.000Z` : '',
    };

    try {
      if (isEditing) {
        await announcementService.update(id, payload);
      } else {
        await announcementService.create(payload);
      }
      navigate('/admin/announcements', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save announcement.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="cc-card py-20 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        <p className="text-sm text-slate-500">Loading announcement...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <Link
        to="/admin/announcements"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Announcements
      </Link>

      <PageHeader
        title={isEditing ? 'Edit Announcement' : 'New Announcement'}
        subtitle="Announcements appear to students automatically until their expiry date passes."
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
          <Input
            label="Title"
            name="title"
            placeholder="e.g. Placement Drive Orientation Tomorrow"
            value={formData.title}
            onChange={handleChange('title')}
            required
          />

          <Textarea
            label="Description"
            name="description"
            rows={5}
            placeholder="Write the full campus notice or instructions for students..."
            value={formData.description}
            onChange={handleChange('description')}
            required
          />

          <div className="grid sm:grid-cols-3 gap-4">
            <Select
              label="Category"
              name="category"
              options={ANNOUNCEMENT_CATEGORIES}
              value={formData.category}
              onChange={handleChange('category')}
              required
            />
            <Select
              label="Priority"
              name="priority"
              options={ANNOUNCEMENT_PRIORITIES}
              value={formData.priority}
              onChange={handleChange('priority')}
              required
            />
            <Input
              label="Expiry Date"
              name="expiryDate"
              type="date"
              value={formData.expiryDate}
              onChange={handleChange('expiryDate')}
              required
            />
          </div>

          <div className="pt-3 flex flex-wrap items-center justify-end gap-3">
            <Link to="/admin/announcements">
              <Button variant="secondary" type="button">
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={submitting} icon={submitting ? Loader2 : Save}>
              {submitting
                ? 'Saving...'
                : isEditing
                ? 'Update Announcement'
                : 'Publish Announcement'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
