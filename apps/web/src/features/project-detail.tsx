'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, CalendarDays, CheckCheck, Copy, Layers, Plus, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { api, post } from '@/lib/api';
import { statusLabels, statusOrder, type Project, type Task } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState, Loading } from '@/components/ui/states';
import { NewTask } from './project-forms';
import { TaskDetail } from './task-detail';
import { useSession } from './session';

export const ProjectDetail = ({ id }: { id: string }) => {
  const { user } = useSession();
  const [newTask, setNewTask] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [report, setReport] = useState('');
  const project = useQuery({
    queryKey: ['project', id],
    queryFn: () => api<Project>(`/projects/${id}`),
  });
  const tasks = useQuery({
    queryKey: ['tasks', id],
    queryFn: () => api<Task[]>(`/projects/${id}/tasks`),
  });
  const summary = useMutation({
    mutationFn: () => post<{ text: string; source: 'ai' | 'template' }>(`/projects/${id}/summary`),
    onSuccess: (data) => setReport(data.text),
    onError: (error) => toast.error(error.message),
  });
  if (project.isPending || tasks.isPending) return <Loading />;
  if (project.error || tasks.error)
    return (
      <ErrorState
        message={project.error?.message ?? tasks.error?.message}
        retry={() => {
          void project.refetch();
          void tasks.refetch();
        }}
      />
    );
  const data = project.data;
  return (
    <>
      <Link href="/projects" className="back-link">
        <ArrowLeft size={16} />
        All projects
      </Link>
      <div className="project-detail-heading">
        <span className={`project-icon large ${data.color}`}>
          <Layers size={28} />
        </span>
        <div>
          <span className="project-company">{data.company}</span>
          <h1>{data.name}</h1>
          <p>{data.description}</p>
        </div>
      </div>
      <div className="project-detail-toolbar">
        <div>
          <span>
            <CalendarDays size={16} />
            Due {formatDate(data.due_date)}
          </span>
          <span>
            <CheckCheck size={17} />
            {data.completed_tasks} of {data.total_tasks} completed
          </span>
        </div>
        <div>
          {user.role === 'manager' && (
            <Button
              variant="secondary"
              onClick={() => {
                setReport('');
                setReportOpen(true);
                summary.mutate();
              }}
            >
              <Sparkles size={16} />
              Draft update
            </Button>
          )}
          <Button onClick={() => setNewTask(true)}>
            <Plus size={17} />
            Add request
          </Button>
        </div>
      </div>
      <div className="board" aria-label="Project task board">
        {statusOrder.map((status) => (
          <section className={`board-column column-${status}`} key={status}>
            <div className="board-heading">
              <h2>
                <span className={`status-dot status-${status}`} />
                {statusLabels[status]}
              </h2>
              <span>{tasks.data.filter((task) => task.status === status).length}</span>
            </div>
            <div className="board-tasks">
              {tasks.data
                .filter((task) => task.status === status)
                .map((task) => (
                  <button className="task-card" key={task.id} onClick={() => setSelected(task.id)}>
                    <span className={`priority priority-${task.priority}`}>{task.priority}</span>
                    <h3>{task.title}</h3>
                    <p>{task.description || 'Open to see the details.'}</p>
                    <div>
                      <span>
                        <CalendarDays size={13} />
                        {formatDate(task.due_date)}
                      </span>
                      {status === 'review' && <CheckCheck size={17} />}
                    </div>
                  </button>
                ))}
              {!tasks.data.some((task) => task.status === status) && (
                <div className="board-empty">
                  {status === 'todo'
                    ? 'A little room for the next idea.'
                    : 'Nothing here just yet.'}
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
      <NewTask projectId={id} open={newTask} onOpenChange={setNewTask} />
      <TaskDetail taskId={selected} onClose={() => setSelected(null)} />
      <Dialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        title="A project update, ready to shape"
        description="Review and edit before sharing with your client."
        wide
      >
        {summary.isPending ? (
          <Loading />
        ) : summary.error ? (
          <ErrorState message={summary.error.message} retry={() => summary.mutate()} />
        ) : (
          <>
            <span className="report-source">
              {summary.data?.source === 'ai'
                ? 'AI-assisted draft'
                : 'Built from your project’s task statuses'}
            </span>
            <label className="sr-only" htmlFor="report">
              Project update
            </label>
            <textarea
              id="report"
              className="report-editor"
              rows={14}
              value={report}
              onChange={(event) => setReport(event.target.value)}
            />
            <div className="form-actions">
              <Button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(report);
                    toast.success('Update copied');
                  } catch {
                    toast.error('Select the text and copy it manually.');
                  }
                }}
              >
                <Copy size={16} />
                Copy update
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
};
