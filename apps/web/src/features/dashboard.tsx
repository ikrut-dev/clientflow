'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCheck,
  CircleCheck,
  Clock3,
  FolderKanban,
  Plus,
} from 'lucide-react';
import { api } from '@/lib/api';
import type { Dashboard as DashboardData } from '@/lib/types';
import { formatDate, initials } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Empty, ErrorState, Loading } from '@/components/ui/states';
import { ProjectCard } from './project-card';
import { NewProject } from './project-forms';
import { TaskDetail } from './task-detail';
import { useSession } from './session';

export const Dashboard = () => {
  const { user } = useSession();
  const [newProject, setNewProject] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api<DashboardData>('/dashboard'),
  });
  if (query.isPending) return <Loading />;
  if (query.error)
    return <ErrorState message={query.error.message} retry={() => void query.refetch()} />;
  const { projects, tasks, activity } = query.data;
  const reviews = tasks.filter((task) => task.status === 'review');
  const completed = tasks.filter((task) => task.status === 'done').length;
  const active = tasks.filter((task) => task.status === 'in_progress').length;
  const stats = [
    {
      label: 'Active projects',
      value: projects.filter((p) => !p.total_tasks || p.completed_tasks < p.total_tasks).length,
      icon: FolderKanban,
      color: 'blue',
      note: 'A shared space for every idea',
    },
    {
      label: 'In progress',
      value: active,
      icon: Clock3,
      color: 'purple',
      note: 'Good things in the making',
    },
    {
      label: 'Awaiting approval',
      value: reviews.length,
      icon: CheckCheck,
      color: 'orange',
      note: 'Ready for a fresh pair of eyes',
    },
    {
      label: 'Tasks completed',
      value: completed,
      icon: CircleCheck,
      color: 'green',
      note: 'One step closer to the finish',
    },
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR WORK, AT A GLANCE</div>
          <h1>
            Welcome back, {user.name.split(' ')[0]}
            <span className="heading-dot">.</span>
          </h1>
          <p>Here’s where things stand. Let’s keep the good work going.</p>
        </div>
        {user.role === 'manager' && (
          <Button onClick={() => setNewProject(true)}>
            <Plus size={17} />
            New project
          </Button>
        )}
      </div>
      <section className="stats-grid" aria-label="Workspace statistics">
        {stats.map(({ label, value, icon: Icon, color, note }) => (
          <div className="stat-card" key={label}>
            <div className="stat-top">
              <span>{label}</span>
              <span className={`stat-icon ${color}`}>
                <Icon size={18} />
              </span>
            </div>
            <strong className="stat-value">{String(value).padStart(2, '0')}</strong>
            <p>{note}</p>
          </div>
        ))}
      </section>
      <div className="dashboard-columns">
        <div className="dashboard-main">
          <section>
            <div className="section-heading">
              <h2>
                Projects in motion <span className="count-badge">{projects.length}</span>
              </h2>
              <Link href="/projects" className="text-link">
                All projects
                <ArrowRight size={15} />
              </Link>
            </div>
            {projects.length ? (
              <div className="project-grid dashboard-projects">
                {projects.slice(0, 3).map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            ) : (
              <Empty
                title="A fresh workspace"
                description="Create a project to bring your work and feedback together."
              />
            )}
          </section>
          <section className="review-section">
            <div className="section-heading">
              <div>
                <h2>Ready for a closer look</h2>
                <p>A little feedback keeps a project moving.</p>
              </div>
              <Link href="/reviews" className="text-link">
                View all
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className="review-table">
              {reviews.length ? (
                reviews.slice(0, 4).map((task) => (
                  <button className="review-row" key={task.id} onClick={() => setTaskId(task.id)}>
                    <span className="review-task-icon">
                      <CheckCheck size={19} />
                    </span>
                    <span className="review-task-name">
                      <strong>{task.title}</strong>
                      <span>{projects.find((p) => p.id === task.project_id)?.name}</span>
                    </span>
                    <span className="pill pill-review">In review</span>
                    <span className="review-date">{formatDate(task.due_date)}</span>
                    <ArrowUpRight size={17} />
                  </button>
                ))
              ) : (
                <Empty
                  title="All caught up"
                  description="Work that’s ready for approval will appear here."
                />
              )}
            </div>
          </section>
        </div>
        <aside className="activity-panel">
          <div className="section-heading">
            <h2>The latest</h2>
            <span className="activity-indicator" />
          </div>
          <p className="activity-subtitle">Small steps. Steady progress.</p>
          <div className="activity-list">
            {activity.map((item) => (
              <div className="activity-item" key={item.id}>
                <span className="avatar small">{initials(item.actor)}</span>
                <div>
                  <p>
                    <strong>{item.actor}</strong> {item.action}.
                  </p>
                  <span>
                    {projects.find((p) => p.id === item.project_id)?.company} ·{' '}
                    {formatDate(item.created_at)}
                  </span>
                </div>
              </div>
            ))}
            {activity.length === 0 && (
              <p className="muted">Your project updates will appear here.</p>
            )}
          </div>
          <div className="progress-note">
            <span className="progress-note-icon">
              <CheckCheck size={22} />
            </span>
            <h3>
              Less chasing.
              <br />
              More creating.
            </h3>
            <p>Everything your client needs, in one shared space.</p>
          </div>
        </aside>
      </div>
      <NewProject open={newProject} onOpenChange={setNewProject} />
      <TaskDetail taskId={taskId} onClose={() => setTaskId(null)} />
    </>
  );
};
