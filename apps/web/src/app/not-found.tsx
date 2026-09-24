import Link from 'next/link';
const NotFound = () => (
  <main className="empty-state">
    <h1>Page not found</h1>
    <p>This page may have moved, or the link is incomplete.</p>
    <Link href="/dashboard" className="button button-primary">
      Back to overview
    </Link>
  </main>
);
export default NotFound;
