import type { ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { SessionGuard } from '@/features/session';
const WorkspaceLayout = ({ children }: { children: ReactNode }) => (
  <SessionGuard>
    <AppShell>{children}</AppShell>
  </SessionGuard>
);
export default WorkspaceLayout;
