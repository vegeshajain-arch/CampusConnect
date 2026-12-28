import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Loader2, Save } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import Button from '../../components/common/Button';
import { Input, Select, Textarea } from '../../components/common/FormField';
import eventService from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { EVENT_CATEGORIES, EVENT_STATUSES } from '../../utils/constants';
import { isSafeExternalUrl, toDateInputValue } from '../../utils/dateUtils';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'Workshop',
  image: '',
  venue: '',
  eventDate: '',
  startTime: '10:00',
  endTime: '12:00',
  registrationDeadline: '',
  maxParticipants: '100',
  organizer: '',
  status: 'Upcoming',
};

export default function EventFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditing) return;

    const loadEvent = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await eventService.getById(id);
        const event = response.event;
        setFormData({
          title: event.title || '',
          description: event.description || '',
          category: event.category || 'Workshop',
          image: event.image || '',
          venue: event.venue || '',
          eventDate: toDateInputValue(event.eventDate),
          startTime: event.startTime || '10:00',
          endTime: event.endTime || '12:00',
          registrationDeadline: toDateInputValue(event.registrationDeadline),
          maxParticipants: String(event.maxParticipants || 100),
          organizer: event.organizer || '',
          status: event.status || 'Upcoming',
        });
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load event details.'));
      } finally {
        setLoading(false);
      }
    };

    loadEvent();
  }, [id, isEditing]);

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.image.trim() && !isSafeExternalUrl(formData.image.trim())) {
      setError('Event image URL must start with http:// or https://.');
      return;
    }

    setSubmitting(true);

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category,
      image: formData.image.trim(),
      venue: formData.venue.trim(),
      eventDate: formData.eventDate ? `${formData.eventDate}T12:00:00.000Z` : '',
      startTime: formData.startTime.trim(),
      endTime: formData.endTime.trim(),
      registrationDeadline: formData.registrationDeadline
        ? `${formData.registrationDeadline}T23:59:59.000Z`
        : '',
      maxParticipants: Number(formData.maxParticipants),
      organizer: formData.organizer.trim(),
      status: formData.status,
    };

    try {
      if (isEditing) {
        await eventService.update(id, payload);
      } else {
        await eventService.create(payload);
      }
      navigate('/admin/events', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save event.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="cc-card py-20 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        <p className="text-sm text-slate-500">Loading event...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        to="/admin/events"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      <PageHeader
        title={isEditing ? 'Edit College Event' : 'Create College Event'}
        subtitle="Configure schedule, venue, capacity, and registration rules."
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
              label="Event Title"
              name="title"
              placeholder="e.g. Annual Tech Symposium 2027"
              value={formData.title}
              onChange={handleChange('title')}
              required
            />
            <Input
              label="Organizer"
              name="organizer"
              placeholder="e.g. Computer Science Society"
              value={formData.organizer}
              onChange={handleChange('organizer')}
              required
            />
          </div>

          <Textarea
            label="Event Description"
            name="description"
            rows={4}
            placeholder="Share agenda, speakers, prerequisites, and participation details..."
            value={formData.description}
            onChange={handleChange('description')}
            required
          />

          <div className="grid sm:grid-cols-3 gap-4">
            <Select
              label="Category"
              name="category"
              options={EVENT_CATEGORIES}
              value={formData.category}
              onChange={handleChange('category')}
              required
            />
            <Input
              label="Venue"
              name="venue"
              placeholder="e.g. Main Auditorium"
              value={formData.venue}
              onChange={handleChange('venue')}
              required
            />
            <Select
              label="Status"
              name="status"
              options={EVENT_STATUSES}
              value={formData.status}
              onChange={handleChange('status')}
              required
            />
          </div>

          <div className="grid sm:grid-cols-4 gap-4">
            <Input
              label="Event Date"
              name="eventDate"
              type="date"
              value={formData.eventDate}
              onChange={handleChange('eventDate')}
              required
            />
            <Input
              label="Start Time"
              name="startTime"
              type="time"
              value={formData.startTime}
              onChange={handleChange('startTime')}
              required
            />
            <Input
              label="End Time"
              name="endTime"
              type="time"
              value={formData.endTime}
              onChange={handleChange('endTime')}
              required
            />
            <Input
              label="Max Participants"
              name="maxParticipants"
              type="number"
              min="1"
              value={formData.maxParticipants}
              onChange={handleChange('maxParticipants')}
              required
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Registration Deadline"
              name="registrationDeadline"
              type="date"
              value={formData.registrationDeadline}
              onChange={handleChange('registrationDeadline')}
              required
            />
            <Input
              label="Banner Image URL (Optional)"
              name="image"
              type="url"
              placeholder="https://example.com/banner.jpg"
              value={formData.image}
              onChange={handleChange('image')}
            />
          </div>

          <div className="pt-3 flex flex-wrap items-center justify-end gap-3">
            <Link to="/admin/events">
              <Button variant="secondary" type="button">
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={submitting} icon={submitting ? Loader2 : Save}>
              {submitting ? 'Saving...' : isEditing ? 'Update Event' : 'Publish Event'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
