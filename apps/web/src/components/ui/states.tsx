import { FolderOpen, RotateCcw } from 'lucide-react';
import { Button } from './button';

export const Loading = () => (
  <div className="loading-state" role="status" aria-label="Loading">
    <div className="skeleton skeleton-title" />
    <div className="skeleton-row">
      {[1, 2, 3].map((n) => (
        <div key={n} className="skeleton skeleton-card" />
      ))}
    </div>
    <div className="skeleton skeleton-panel" />
  </div>
);
export const ErrorState = ({ message, retry }: { message?: string; retry: () => void }) => (
  <div className="empty-state" role="alert">
    <RotateCcw />
    <h3>Let’s try that again</h3>
    <p>{message ?? 'We couldn’t load this page.'}</p>
    <Button variant="secondary" onClick={retry}>
      Retry
    </Button>
  </div>
);
export const Empty = ({ title, description }: { title: string; description: string }) => (
  <div className="empty-state">
    <FolderOpen />
    <h3>{title}</h3>
    <p>{description}</p>
  </div>
);
