import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import Logo from '../components/common/Logo';
import Button from '../components/common/Button';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-surface-canvas flex flex-col items-center justify-center px-4 text-center">
      <Logo to="/" size="lg" className="mb-8" />
      <div className="cc-card max-w-md w-full p-8 space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 border border-brand-100">
          <Compass className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Page not found</h1>
        <p className="text-sm text-slate-500">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/">
            <Button>Go Home</Button>
          </Link>
          <Link to="/student/dashboard">
            <Button variant="secondary">Student Preview</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
