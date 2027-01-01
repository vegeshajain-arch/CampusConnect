import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  AlertCircle,
  Loader2,
  Save,
  UploadCloud,
  Trash2,
  RefreshCw,
  Info,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { Input, Select, Textarea } from '../../components/common/FormField';
import eventService from '../../services/eventService';
import { getErrorMessage } from '../../services/api';
import { EVENT_CATEGORIES, EVENT_STATUSES } from '../../utils/constants';
import { getTodayInputValue, toDateInputValue } from '../../utils/dateUtils';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'Workshop',
  image: '',
  imagePublicId: '',
  imageMeta: null,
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
  const fileInputRef = useRef(null);
  const isEditing = Boolean(id);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [originalEventDate, setOriginalEventDate] = useState('');
  const todayInputValue = getTodayInputValue();
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadConfigured, setUploadConfigured] = useState(true);
  const [imageError, setImageError] = useState('');

  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    eventService
      .getUploadStatus()
      .then((res) => setUploadConfigured(Boolean(res?.configured)))
      .catch(() => setUploadConfigured(false));
  }, []);

  useEffect(() => {
    if (!isEditing) return;

    const loadEvent = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await eventService.getById(id);
        const event = response.event;
        const loadedDate = toDateInputValue(event.eventDate);
        setOriginalEventDate(loadedDate);
        setFormData({
          title: event.title || '',
          description: event.description || '',
          category: event.category || 'Workshop',
          image: event.image || '',
          imagePublicId: event.imagePublicId || '',
          imageMeta: event.imageMeta || null,
          venue: event.venue || '',
          eventDate: loadedDate,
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

  // Manage object URL lifecycle cleanly
  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl('');
      return undefined;
    }
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleFilePicked = (file) => {
    if (!file) return;
    setImageError('');

    if (!ALLOWED_TYPES.includes(file.type)) {
      setImageError('Please select a valid JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setImageError('Image size must be 5 MB or smaller.');
      return;
    }

    setSelectedFile(file);
  };

  const handleRemoveImage = () => {
    setImageError('');
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setFormData((prev) => ({
      ...prev,
      image: '',
      imagePublicId: '',
      imageMeta: null,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setImageError('');
    setSubmitting(true);

    let nextImage = formData.image;
    let nextPublicId = formData.imagePublicId;
    let nextMeta = formData.imageMeta;
    let newlyUploadedPublicId = '';

    // Upload newly selected image first; if upload fails, preserve existing event data intact
    if (selectedFile) {
      setUploadingImage(true);
      try {
        const uploadRes = await eventService.uploadImage(selectedFile);
        nextImage = uploadRes.image;
        nextPublicId = uploadRes.imagePublicId || '';
        nextMeta = uploadRes.imageMeta || null;
        newlyUploadedPublicId = nextPublicId;
      } catch (uploadErr) {
        setUploadingImage(false);
        setSubmitting(false);
        setImageError(
          getErrorMessage(
            uploadErr,
            'Image upload failed. Your existing event details have been preserved.'
          )
        );
        return;
      } finally {
        setUploadingImage(false);
      }
    }

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category,
      image: nextImage,
      imagePublicId: nextPublicId,
      ...(nextMeta ? { imageMeta: nextMeta } : {}),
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
      // Best-effort cleanup of newly uploaded image if the DB save failed
      if (newlyUploadedPublicId) {
        eventService.cleanupUploadedImage(newlyUploadedPublicId).catch(() => {});
      }
      setError(getErrorMessage(err, 'Failed to save event.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="cc-card py-20 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
        <p className="text-sm text-slate-500">Loading event...</p>
      </div>
    );
  }

  const displayedPreview = previewUrl || formData.image;

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        to="/admin/events"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-violet-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      <PageHeader
        title={isEditing ? 'Edit College Event' : 'Create College Event'}
        subtitle="Events with category Workshop automatically appear in the Student Opportunity Hub with a CAMPUS EVENT badge."
        badge={
          formData.category === 'Workshop' ? (
            <Badge variant="teal">Shown in Opportunity Hub</Badge>
          ) : undefined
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
          {/* Event Banner Image Upload */}
          <div className="space-y-2">
            <label className="cc-label">Event Banner Image (Optional)</label>

            {!uploadConfigured && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-900">
                <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Cloudinary image storage is not configured yet. Add{' '}
                  <code className="font-semibold">CLOUDINARY_CLOUD_NAME</code>,{' '}
                  <code className="font-semibold">CLOUDINARY_API_KEY</code>, and{' '}
                  <code className="font-semibold">CLOUDINARY_API_SECRET</code> in{' '}
                  <code>backend/.env</code> to upload new images. Existing event images remain
                  preserved.
                </span>
              </div>
            )}

            {imageError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-800"
              >
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{imageError}</span>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleFilePicked(e.target.files?.[0])}
              className="hidden"
            />

            {displayedPreview ? (
              <div className="rounded-2xl border border-surface-border bg-surface-subtle overflow-hidden">
                <div className="relative h-52 sm:h-64 w-full bg-indigo-900">
                  <img
                    src={displayedPreview}
                    alt="Event banner preview"
                    className="h-full w-full object-cover"
                  />
                  {selectedFile && (
                    <span className="absolute top-3 left-3 rounded-full bg-indigo-900/90 px-2.5 py-1 text-[11px] font-semibold text-sky-300">
                      New image ready to upload
                    </span>
                  )}
                </div>
                <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-white border-t border-surface-border">
                  <div className="text-xs text-slate-600 truncate">
                    {selectedFile
                      ? `${selectedFile.name} (${(selectedFile.size / 1024 / 1024).toFixed(2)} MB)`
                      : formData.imageMeta?.originalName || 'Current event banner'}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      icon={RefreshCw}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Change Image
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      icon={Trash2}
                      onClick={handleRemoveImage}
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFilePicked(e.dataTransfer.files?.[0]);
                }}
                className="w-full rounded-2xl border-2 border-dashed border-surface-border bg-surface-subtle hover:border-sky-400 hover:bg-violet-50/30 transition-all px-6 py-10 text-center flex flex-col items-center gap-2"
              >
                <div className="h-12 w-12 rounded-2xl bg-indigo-900 text-sky-300 flex items-center justify-center">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-charcoal">
                  Click to upload or drag &amp; drop event banner
                </p>
                <p className="text-xs text-slate-500">JPG, PNG, or WebP · Maximum 5 MB · Stored on Cloudinary</p>
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Event Title"
              name="title"
              placeholder="e.g. Cloud & DevOps Hands-On Workshop"
              value={formData.title}
              onChange={handleChange('title')}
              required
            />
            <Input
              label="Organizer"
              name="organizer"
              placeholder="e.g. Campus Coding Society"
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
              placeholder="e.g. CS Auditorium"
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
              min={!isEditing || formData.eventDate !== originalEventDate ? todayInputValue : undefined}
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

          <Input
            label="Registration Deadline"
            name="registrationDeadline"
            type="date"
            value={formData.registrationDeadline}
            onChange={handleChange('registrationDeadline')}
            className="sm:max-w-xs"
            required
          />

          <div className="pt-3 flex flex-wrap items-center justify-end gap-3 border-t border-surface-border">
            <Link to="/admin/events">
              <Button variant="secondary" type="button">
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={submitting} icon={submitting ? Loader2 : Save}>
              {uploadingImage
                ? 'Uploading image...'
                : submitting
                ? 'Saving event...'
                : isEditing
                ? 'Update Event'
                : 'Publish Event'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
