import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Plus,
  Search,
  Pencil,
  Trash2,
  ExternalLink,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import Tabs from '../../components/common/Tabs';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import opportunityService from '../../services/opportunityService';
import { getErrorMessage } from '../../services/api';
import { OPPORTUNITY_CATEGORIES } from '../../utils/constants';
import { formatDate, isSafeExternalUrl } from '../../utils/dateUtils';

const PAGE_LIMIT = 10;

export default function ManageOpportunitiesPage() {
  const [statusTab, setStatusTab] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [opportunities, setOpportunities] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await opportunityService.list({
        status: statusTab,
        category: categoryFilter,
        search: appliedSearch,
        page,
        limit: PAGE_LIMIT,
        sort: 'newest',
      });
      setOpportunities(response.opportunities || []);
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
      setError(getErrorMessage(err, 'Unable to load opportunities.'));
    } finally {
      setLoading(false);
    }
  }, [statusTab, categoryFilter, appliedSearch, page]);

  useEffect(() => {
    fetchOpportunities();
  }, [fetchOpportunities]);

  const handleSearch = (e) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
    setPage(1);
  };

  const handleToggleStatus = async (opportunity) => {
    const nextStatus = opportunity.status === 'Active' ? 'Expired' : 'Active';
    setBusyId(opportunity._id);
    setActionError('');
    try {
      await opportunityService.updateStatus(opportunity._id, nextStatus);
      await fetchOpportunities();
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to change opportunity status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    setActionError('');
    try {
      await opportunityService.remove(id);
      setConfirmDeleteId(null);
      await fetchOpportunities();
    } catch (err) {
      setActionError(getErrorMessage(err, 'Unable to delete opportunity.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage Opportunities"
        subtitle="Create, edit, verify, toggle status, or delete opportunities across all 7 categories."
        badge={
          <Badge variant="violet" dot>
            {loading ? 'Loading...' : `${pagination.total} Records`}
          </Badge>
        }
        actions={
          <Link to="/admin/opportunities/new">
            <Button icon={Plus}>Add Opportunity</Button>
          </Link>
        }
      />

      <Tabs
        tabs={[
          { id: 'all', label: 'All Opportunities' },
          { id: 'Active', label: 'Active' },
          { id: 'Expired', label: 'Expired' },
        ]}
        activeTab={statusTab}
        onChange={(nextTab) => {
          setStatusTab(nextTab);
          setPage(1);
        }}
      />

      {/* Search & Category Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <form onSubmit={handleSearch} className="cc-card p-1.5 flex items-center gap-2 flex-1 max-w-lg">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search title or organisation..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-transparent focus:outline-none text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <Button type="submit" size="sm">
            Search
          </Button>
        </form>

        <div className="flex items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="h-10 rounded-xl border border-surface-border bg-white px-3 text-xs font-semibold text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15"
          >
            <option value="">All Categories</option>
            {OPPORTUNITY_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchOpportunities}
            icon={RefreshCw}
            aria-label="Refresh list"
          >
            Refresh
          </Button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center gap-2 text-xs text-rose-800"
        >
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {loading ? (
        <div className="cc-card py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          <p className="text-sm text-slate-500">Loading opportunities...</p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="cc-card p-8 text-center flex flex-col items-center gap-3 border-rose-200"
        >
          <AlertCircle className="h-6 w-6 text-rose-600" />
          <p className="text-sm font-semibold text-slate-900">Failed to load records</p>
          <p className="text-xs text-slate-500">{error}</p>
          <Button variant="secondary" size="sm" onClick={fetchOpportunities}>
            Retry
          </Button>
        </div>
      ) : opportunities.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No opportunities found"
          description={
            appliedSearch || categoryFilter || statusTab !== 'all'
              ? 'No listings match the current filter criteria.'
              : 'Get started by creating your first verified internship, hackathon, scholarship, or workshop.'
          }
          secondaryAction={
            <Link to="/admin/opportunities/new">
              <Button icon={Plus}>Add Opportunity</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="cc-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-surface-border bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Opportunity</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Mode</th>
                    <th className="py-3.5 px-4">Deadline</th>
                    <th className="py-3.5 px-4">Source</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border text-sm">
                  {opportunities.map((opp) => {
                    const expired = opp.isExpired || opp.status === 'Expired';
                    const isBusy = busyId === opp._id;
                    const safeUrl = isSafeExternalUrl(opp.applicationUrl)
                      ? opp.applicationUrl
                      : null;

                    return (
                      <tr key={opp._id} className="hover:bg-surface-subtle/70 transition-colors">
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="font-semibold text-slate-900 truncate">{opp.title}</div>
                          <div className="text-xs text-slate-500 truncate mt-0.5">
                            {opp.organisation}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Badge variant="brand">{opp.category}</Badge>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600">
                          {opp.mode}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums text-slate-700">
                          {formatDate(opp.deadline)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-500">
                          {opp.sourceName}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleStatus(opp)}
                            title="Click to toggle Active / Expired status"
                            className="focus:outline-none disabled:opacity-50"
                          >
                            <Badge variant={expired ? 'danger' : 'success'} dot>
                              {expired ? 'Expired' : 'Active'}
                            </Badge>
                          </button>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-right">
                          {confirmDeleteId === opp._id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="danger"
                                disabled={isBusy}
                                onClick={() => handleDelete(opp._id)}
                              >
                                {isBusy ? 'Deleting...' : 'Confirm'}
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              {safeUrl && (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-brand-50 transition-colors"
                                  title="Open application URL"
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </a>
                              )}
                              <Link
                                to={`/admin/opportunities/${opp._id}/edit`}
                                className="p-2 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-brand-50 transition-colors"
                                title="Edit opportunity"
                              >
                                <Pencil className="h-4 w-4" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(opp._id)}
                                className="p-2 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                                title="Delete opportunity"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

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
