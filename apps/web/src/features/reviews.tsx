'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, CalendarDays, CheckCheck } from 'lucide-react';
import { api } from '@/lib/api';
import type { Dashboard } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { Empty, ErrorState, Loading } from '@/components/ui/states';
import { TaskDetail } from './task-detail';
import { useSession } from './session';

export const Reviews = () => {
  const { user } = useSession();
  const [taskId, setTaskId] = useState<string | null>(null);
  const query = useQuery({ queryKey: ['dashboard'], queryFn: () => api<Dashboard>('/dashboard') });
  if (query.isPending) return <Loading />;
  if (query.error)
    return <ErrorState message={query.error.message} retry={() => void query.refetch()} />;
  const tasks = query.data.tasks.filter((task) => task.status === 'review');
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">THE FINAL YES</div>
          <h1>
            Great work deserves a look<span className="heading-dot">.</span>
          </h1>
          <p>
            {user.role === 'client'
              ? 'Review the details, share your thoughts, and give the go-ahead.'
              : 'See what’s ready and waiting for your clients’ feedback.'}
          </p>
        </div>
        <span className="review-total">
          <CheckCheck size={20} />
          {tasks.length} awaiting approval
        </span>
      </div>
      {tasks.length ? (
        <div className="approval-grid">
          {tasks.map((task) => (
            <button className="approval-card" key={task.id} onClick={() => setTaskId(task.id)}>
              <div>
                <span className="pill pill-review">Ready for review</span>
                <ArrowUpRight size={18} />
              </div>
              <span className="project-company">
                {query.data.projects.find((project) => project.id === task.project_id)?.name}
              </span>
              <h2>{task.title}</h2>
              <p>{task.description}</p>
              <footer>
                <span>
                  <CalendarDays size={15} />
                  {formatDate(task.due_date)}
                </span>
                <strong>Open review →</strong>
              </footer>
            </button>
          ))}
        </div>
      ) : (
        <Empty
          title="You’re all caught up"
          description="We’ll keep the next piece of work right here when it’s ready."
        />
      )}
      <TaskDetail taskId={taskId} onClose={() => setTaskId(null)} />
    </>
  );
};
