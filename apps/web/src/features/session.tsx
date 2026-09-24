'use client';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { Session } from '@/lib/types';
import { ErrorState, Loading } from '@/components/ui/states';

const SessionContext = createContext<Session | null>(null);
export const useSession = () => {
  const session = useContext(SessionContext);
  if (!session) throw new Error('Session provider is missing.');
  return session;
};
export const SessionGuard = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const { data, error, refetch, isFetching } = useQuery({
    queryKey: ['session'],
    queryFn: () => api<Session>('/auth/me'),
    retry: false,
  });
  const unauthenticated = error instanceof ApiError && error.status === 401;
  useEffect(() => {
    if (unauthenticated) router.replace('/login');
  }, [router, unauthenticated]);
  if (unauthenticated || (!data && isFetching)) return <Loading />;
  if (error || !data) return <ErrorState message={error?.message} retry={() => void refetch()} />;
  return <SessionContext.Provider value={data}>{children}</SessionContext.Provider>;
};
