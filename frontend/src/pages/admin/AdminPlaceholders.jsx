import { Link, useParams } from 'react-router-dom';
import {
  Briefcase,
  CalendarDays,
  Users,
  Megaphone,
  RefreshCw,
  Plus,
} from 'lucide-react';
import ModulePlaceholder from '../../components/common/ModulePlaceholder';
import Button from '../../components/common/Button';

export function ManageOpportunitiesPage() {
  return (
    <ModulePlaceholder
      title="Manage Opportunities"
      subtitle="Review, create, update, verify, and archive opportunities across all 7 categories."
      phase="Phase 2"
      icon={Briefcase}
      headerActions={
        <Link to="/admin/opportunities/new">
          <Button icon={Plus}>Add Opportunity</Button>
        </Link>
      }
      emptyTitle="No opportunities in the database yet"
      emptyDescription="Create admin-curated opportunities (internships, scholarships, workshops) and manage externally synced listings from this table once Phase 2 APIs are connected."
      plannedItems={[
        'Create, edit, verify, and delete opportunities',
        'URL & deadline validation rules',
        'Duplicate opportunity detection',
        'Filter by source (Admin vs External Provider)',
      ]}
    />
  );
}

export function OpportunityFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  return (
    <ModulePlaceholder
      title={isEditing ? 'Edit Opportunity' : 'Add Opportunity'}
      subtitle="Structured form for creating or updating an opportunity listing."
      phase="Phase 2"
      icon={Briefcase}
      backTo="/admin/opportunities"
      backLabel="Back to Opportunities"
      emptyTitle="Opportunity form schema ready for Phase 2"
      emptyDescription="Will capture title, organisation, description, category, location, mode, stipend/prize, deadline, verified application URL, and source attribution."
      plannedItems={[
        'Category selector (7 supported categories)',
        'Mode selection (Online / Offline / Hybrid)',
        'Application URL validation',
        'Deadline and active/expired status control',
      ]}
    />
  );
}

export function ManageEventsPage() {
  return (
    <ModulePlaceholder
      title="Manage College Events"
      subtitle="Publish and manage campus events, workshops, and seminars."
      phase="Phase 3"
      icon={CalendarDays}
      headerActions={
        <Link to="/admin/events/new">
          <Button icon={Plus}>Create Event</Button>
        </Link>
      }
      emptyTitle="No college events created yet"
      emptyDescription="Events created here will appear on the student Events page with cover images, schedules, venues, and seat-capped registration."
      plannedItems={[
        'Create, edit, publish, and archive events',
        'Set maximum participant capacity',
        'Configure start/end times and registration deadline',
        'Jump directly to event registrations',
      ]}
    />
  );
}

export function EventFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  return (
    <ModulePlaceholder
      title={isEditing ? 'Edit Event' : 'Create Event'}
      subtitle="Configure event details, venue, schedule, and registration rules."
      phase="Phase 3"
      icon={CalendarDays}
      backTo="/admin/events"
      backLabel="Back to Events"
      emptyTitle="Event creation form scheduled for Phase 3"
      emptyDescription="Captures title, description, category, event image, venue, event date, start/end time, registration deadline, maximum participants, and organiser."
      plannedItems={[
        'Event banner image preview',
        'Date, start time, and end time validation',
        'Seat cap & registration deadline rules',
        'Organiser attribution',
      ]}
    />
  );
}

export function AdminEventRegistrationsPage() {
  return (
    <ModulePlaceholder
      title="Event Registrations"
      subtitle="Inspect duplicate-free student registrations across all campus events."
      phase="Phase 3"
      icon={Users}
      backTo="/admin/dashboard"
      emptyTitle="No student registrations recorded"
      emptyDescription="Filter registrations by event, inspect student academic details, and monitor remaining seat counts once the Events module is connected."
      plannedItems={[
        'Event-wise registration counts',
        'Student name, email, branch, and graduation year',
        'Enforced unique registration per student + event',
        'Export-friendly table structure',
      ]}
    />
  );
}

export function ManageAnnouncementsPage() {
  return (
    <ModulePlaceholder
      title="Manage Announcements"
      subtitle="Create and schedule campus announcements with priority and expiry dates."
      phase="Phase 3"
      icon={Megaphone}
      backTo="/admin/dashboard"
      emptyTitle="No announcements created yet"
      emptyDescription="Publish campus-wide notices that display directly inside Student Dashboards until their expiry date passes."
      plannedItems={[
        'Title, description, category, and priority fields',
        'Publishing date and expiry date windows',
        'Edit and remove published announcements',
        'Live student visibility status',
      ]}
    />
  );
}

export function DataSourceStatusPage() {
  return (
    <ModulePlaceholder
      title="Data Source Status"
      subtitle="Monitor external API synchronisation logs and provider health."
      phase="Phase 3"
      icon={RefreshCw}
      backTo="/admin/dashboard"
      emptyTitle="No synchronisation logs recorded yet"
      emptyDescription="Modular provider integrations (including Brabble API for supported hackathons and competitions) will log run history, inserted counts, duplicates skipped, and error status here without disrupting existing MongoDB records."
      plannedItems={[
        'Modular provider health indicators',
        'SyncLog history (fetched, inserted, skipped, errors)',
        'Graceful failure handling without deleting records',
        'Manual admin-triggered sync controls',
      ]}
    />
  );
}
