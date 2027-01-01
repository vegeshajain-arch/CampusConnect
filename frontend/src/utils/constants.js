export const OPPORTUNITY_CATEGORIES = [
  'Internships',
  'Hackathons',
  'Coding Competitions',
  'Case Competitions',
  'Scholarships',
  'Workshops',
  'Other Opportunities',
];

export const OPPORTUNITY_MODES = ['Online', 'Offline', 'Hybrid'];

export const EVENT_CATEGORIES = [
  'Workshop',
  'Seminar',
  'Hackathon',
  'Cultural',
  'Sports',
  'Competition',
  'Tech Talk',
  'Other',
];

export const EVENT_STATUSES = ['Upcoming', 'Ongoing', 'Completed', 'Cancelled'];

export const EVENT_STATUS_BADGE_MAP = {
  Upcoming: 'success',
  Ongoing: 'warning',
  Completed: 'neutral',
  Cancelled: 'danger',
};

export const ANNOUNCEMENT_CATEGORIES = [
  'General',
  'Opportunity',
  'Event',
  'Academic',
  'Deadline',
  'Maintenance',
];

export const ANNOUNCEMENT_PRIORITIES = ['Normal', 'Important', 'Urgent'];

export const PRIORITY_BADGE_MAP = {
  Normal: 'neutral',
  Important: 'warning',
  Urgent: 'danger',
};

export const INTEREST_OPTIONS = [
  'Software Engineering',
  'Web Development',
  'Data Science & AI',
  'Cybersecurity',
  'Product & Design',
  'Cloud & DevOps',
  'Competitive Programming',
  'Business & Strategy',
  'Research & Scholarships',
  'Hardware & IoT',
];

export const YEARS_OF_STUDY = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

export const APP_META = {
  name: 'CampusConnect',
  tagline: 'One Campus. Every Opportunity.',
};

export const CATEGORY_COLOR_MAP = {
  Internships: { bg: 'bg-indigo-50', text: 'text-indigo-800', dot: 'bg-indigo-700' },
  Hackathons: { bg: 'bg-violet-50', text: 'text-violet-700', dot: 'bg-violet-600' },
  'Coding Competitions': { bg: 'bg-sky-50', text: 'text-sky-700', dot: 'bg-sky-500' },
  'Case Competitions': { bg: 'bg-amber-50', text: 'text-amber-800', dot: 'bg-amber-500' },
  Scholarships: { bg: 'bg-emerald-50', text: 'text-emerald-800', dot: 'bg-emerald-600' },
  Workshops: { bg: 'bg-sky-50', text: 'text-sky-800', dot: 'bg-sky-600' },
  'Other Opportunities': { bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-500' },
};
