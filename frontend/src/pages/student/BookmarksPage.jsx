import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Loader2, AlertCircle, Compass } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import OpportunityCard from '../../components/opportunities/OpportunityCard';
import bookmarkService from '../../services/bookmarkService';
import { getErrorMessage } from '../../services/api';

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingId, setPendingId] = useState(null);

  const fetchBookmarks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await bookmarkService.list();
      setBookmarks(response.bookmarks || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load your bookmarks right now.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookmarks();
  }, [fetchBookmarks]);

  const handleRemoveBookmark = async (opportunity) => {
    setPendingId(opportunity._id);
    setError('');
    try {
      await bookmarkService.remove(opportunity._id);
      setBookmarks((prev) =>
        prev.filter((entry) => entry.opportunity?._id !== opportunity._id)
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to remove bookmark right now.'));
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Bookmarks"
        subtitle="Opportunities you have saved to review and apply to before deadlines close."
        badge={
          <Badge variant="brand" dot>
            {loading ? 'Loading...' : `${bookmarks.length} Saved`}
          </Badge>
        }
        actions={
          <Link to="/student/opportunities">
            <Button variant="secondary" icon={Compass}>
              Browse More
            </Button>
          </Link>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-800"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            {error}
          </span>
          <Button variant="ghost" size="sm" onClick={fetchBookmarks}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="cc-card py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          <p className="text-sm text-slate-500">Loading your saved opportunities...</p>
        </div>
      ) : bookmarks.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No bookmarked opportunities yet"
          description="Save internships, hackathons, coding competitions, and scholarships from the Opportunity Hub to track their deadlines here."
          secondaryAction={
            <Link to="/student/opportunities">
              <Button icon={Compass}>Explore Opportunity Hub</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookmarks.map((entry) => (
            <OpportunityCard
              key={entry._id}
              opportunity={entry.opportunity}
              onToggleBookmark={handleRemoveBookmark}
              bookmarkLoading={pendingId === entry.opportunity._id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
