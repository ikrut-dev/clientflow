'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  CheckCheck,
  ChevronDown,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Workflow,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useSession } from '@/features/session';
import { post } from '@/lib/api';
import { initials } from '@/lib/utils';
import type { Session } from '@/lib/types';
import { Button } from './ui/button';

export const Brand = () => (
  <span className="brand">
    <span className="brand-mark">
      <Workflow size={23} strokeWidth={2.2} />
    </span>
    clientflow<span className="brand-period">.</span>
  </span>
);
export const AppShell = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const session = useSession();
  const cache = useQueryClient();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const switchRole = useMutation({
    mutationFn: () =>
      post<Session>('/auth/switch-role', {
        role: session.user.role === 'manager' ? 'client' : 'manager',
      }),
    onSuccess: (data) => {
      cache.clear();
      cache.setQueryData(['session'], data);
      router.push('/dashboard');
      toast.success(`Now viewing as ${data.user.role}`);
    },
    onError: (error) => toast.error(error.message),
  });
  const logout = useMutation({
    mutationFn: () => post('/auth/logout'),
    onSuccess: () => {
      cache.clear();
      router.replace('/login');
    },
    onError: (error) => toast.error(error.message),
  });
  const links = [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/projects', label: 'Projects', icon: FolderKanban },
    { href: '/reviews', label: 'Approvals', icon: CheckCheck },
  ];
  return (
    <div className="app-frame">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      {mobileOpen && (
        <button
          className="nav-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <Link href="/dashboard" className="brand-link" aria-label="ClientFlow home">
          <Brand />
        </Link>
        <button
          className="mobile-close icon-button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        >
          <X />
        </button>
        <div className="workspace">
          <span className="workspace-avatar">N</span>
          <div>
            <strong>{session.workspace}</strong>
            <span>Client workspace</span>
          </div>
          <ChevronDown size={15} />
        </div>
        <span className="nav-label">WORKSPACE</span>
        <nav aria-label="Main navigation">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`nav-link ${pathname.startsWith(href) ? 'active' : ''}`}
              aria-current={pathname.startsWith(href) ? 'page' : undefined}
            >
              <Icon size={19} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          {session.is_demo && (
            <div className="demo-note">
              <span className="demo-label">YOUR OWN SANDBOX</span>
              <strong>Make yourself at home.</strong>
              <p>Explore both sides of a project. Your changes stay in this demo.</p>
              <button disabled={switchRole.isPending} onClick={() => switchRole.mutate()}>
                {switchRole.isPending
                  ? 'Switching…'
                  : `Try ${session.user.role === 'manager' ? 'client' : 'manager'} view`}
                <ArrowUpRight size={15} />
              </button>
            </div>
          )}
          <div className="profile">
            <span className="avatar">{initials(session.user.name)}</span>
            <div>
              <strong>{session.user.name}</strong>
              <span>{session.user.role === 'manager' ? 'Project manager' : 'Client'}</span>
            </div>
            <button
              className="icon-button"
              aria-label="Sign out"
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-frame">
        <header className="topbar">
          <div className="breadcrumb">
            <Button
              variant="ghost"
              size="icon"
              className="mobile-menu"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={20} />
            </Button>
            <span>Workspace</span>
            <span className="breadcrumb-slash">/</span>
            <strong>
              {pathname.startsWith('/projects/')
                ? 'Project details'
                : (links.find((link) => pathname.startsWith(link.href))?.label ?? 'Overview')}
            </strong>
          </div>
          <div className="topbar-right">
            {session.is_demo && <span className="demo-badge">Demo workspace</span>}
            <span className="avatar small">{initials(session.user.name)}</span>
          </div>
        </header>
        <main id="main-content">{children}</main>
        <footer className="app-footer">
          <span>ClientFlow</span>
          <span>A little clarity. A lot of progress.</span>
        </footer>
      </div>
    </div>
  );
};
