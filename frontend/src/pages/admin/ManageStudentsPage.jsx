import { useCallback, useEffect, useState } from 'react';
import {
  GraduationCap,
  Search,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import adminStudentService from '../../services/adminStudentService';
import { getErrorMessage } from '../../services/api';
import { YEARS_OF_STUDY } from '../../utils/constants';
import { formatDate } from '../../utils/dateUtils';

const PAGE_LIMIT = 15;

export default function ManageStudentsPage() {
  const [students, setStudents] = useState([]);
  const [yearBreakdown, setYearBreakdown] = useState([]);
  const [unspecifiedCount, setUnspecifiedCount] = useState(0);
  const [yearFilter, setYearFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await adminStudentService.list({
        page,
        limit: PAGE_LIMIT,
        search: appliedSearch,
        yearOfStudy: yearFilter,
      });
      setStudents(response.students || []);
      setYearBreakdown(response.yearBreakdown || []);
      setUnspecifiedCount(response.unspecifiedCount || 0);
      setPagination(
        response.pagination || {
          page: 1,
          total: 0,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        }
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load student directory.'));
    } finally {
      setLoading(false);
    }
  }, [page, appliedSearch, yearFilter]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleSearch = (e) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Directory"
        subtitle="View registered students, current year of study, graduation cohort, and interests."
        badge={
          <Badge variant="navy" dot>
            {loading ? 'Loading...' : `${pagination.total} Students`}
          </Badge>
        }
        actions={
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={loadStudents}>
            Refresh
          </Button>
        }
      />

      {/* Year of Study Breakdown Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {YEARS_OF_STUDY.map((year) => {
          const entry = yearBreakdown.find((item) => item.year === year);
          const count = entry?.count || 0;
          const active = yearFilter === year;
          return (
            <button
              key={year}
              type="button"
              onClick={() => {
                setYearFilter(active ? '' : year);
                setPage(1);
              }}
              className={`cc-card p-4 text-left transition-all border-t-[3px] ${
                active
                  ? 'border-t-violet-600 ring-2 ring-sky-500/20 bg-violet-50/40'
                  : 'border-t-indigo-800 hover:border-sky-300'
              }`}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {year}
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-charcoal tabular-nums">
                {loading ? '—' : count}
              </p>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setYearFilter(yearFilter === 'unspecified' ? '' : 'unspecified');
            setPage(1);
          }}
          className={`cc-card p-4 text-left transition-all border-t-[3px] ${
            yearFilter === 'unspecified'
              ? 'border-t-amber-500 ring-2 ring-amber-400/25 bg-amber-50/40'
              : 'border-t-slate-300 hover:border-amber-300'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Not Set
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-700 tabular-nums">
            {loading ? '—' : unspecifiedCount}
          </p>
        </button>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <form onSubmit={handleSearch} className="cc-card p-1.5 flex items-center gap-2 flex-1 max-w-lg">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email, or branch..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-transparent focus:outline-none text-charcoal placeholder:text-slate-400"
            />
          </div>
          <Button type="submit" variant="navy" size="sm">
            Search
          </Button>
        </form>

        <select
          value={yearFilter}
          onChange={(e) => {
            setYearFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by current year of study"
          className="h-10 rounded-xl border border-surface-border bg-white px-3 text-xs font-semibold text-indigo-800 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-sky-500/15"
        >
          <option value="">All Years of Study</option>
          {YEARS_OF_STUDY.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
          <option value="unspecified">Not Specified (Legacy)</option>
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center gap-2 text-xs text-rose-800"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="cc-card py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
          <p className="text-sm text-slate-500">Loading students...</p>
        </div>
      ) : students.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No students found"
          description={
            appliedSearch || yearFilter
              ? 'No registered student accounts match your search or year filter.'
              : 'Registered student accounts will appear here once students sign up.'
          }
        />
      ) : (
        <div className="space-y-4">
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-surface-border bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Student</th>
                    <th className="py-3.5 px-4">Course &amp; Branch</th>
                    <th className="py-3.5 px-4">Current Year</th>
                    <th className="py-3.5 px-4">Graduation Year</th>
                    <th className="py-3.5 px-4">Interests</th>
                    <th className="py-3.5 px-5">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border text-sm">
                  {students.map((student) => (
                    <tr key={student._id} className="hover:bg-surface-subtle/70">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-charcoal">{student.name}</div>
                        <div className="text-xs text-slate-500">{student.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        <div>{[student.course, student.branch].filter(Boolean).join(' · ') || '—'}</div>
                        {student.college && (
                          <div className="text-[11px] text-slate-400">{student.college}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {student.currentYearOfStudy ? (
                          <Badge variant="brand">{student.currentYearOfStudy}</Badge>
                        ) : (
                          <Badge variant="neutral">Not specified</Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold text-indigo-800 tabular-nums">
                        {student.graduationYear || '—'}
                      </td>
                      <td className="py-3.5 px-4 max-w-[220px]">
                        <div className="flex flex-wrap gap-1">
                          {Array.isArray(student.interests) && student.interests.length > 0 ? (
                            student.interests.slice(0, 2).map((interest) => (
                              <span
                                key={interest}
                                className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                              >
                                {interest}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                          {student.interests?.length > 2 && (
                            <span className="text-[10px] text-slate-400 self-center">
                              +{student.interests.length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap text-xs text-slate-500 tabular-nums">
                        {formatDate(student.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-slate-500 tabular-nums">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  icon={ChevronLeft}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                  iconRight={ChevronRight}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
