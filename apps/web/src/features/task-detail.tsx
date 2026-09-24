'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Check, CheckCheck, MessageSquare, Send } from 'lucide-react';
import { toast } from 'sonner';
import { api, post } from '@/lib/api';
import { statusLabels, type Status, type Task, type TaskDetail as Detail } from '@/lib/types';
import { formatDate, initials } from '@/lib/utils';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ErrorState, Loading } from '@/components/ui/states';
import { useSession } from './session';

const managerActions: Record<Status, { status: Status; label: string }[]> = {
  todo: [{ status: 'in_progress', label: 'Start working' }],
  in_progress: [
    { status: 'review', label: 'Submit for review' },
    { status: 'todo', label: 'Move to do' },
  ],
  review: [{ status: 'in_progress', label: 'Continue working' }],
  done: [{ status: 'in_progress', label: 'Reopen task' }],
};
export const TaskDetail = ({ taskId, onClose }: { taskId: string | null; onClose: () => void }) => {
  const { user } = useSession();
  const cache = useQueryClient();
  const [body, setBody] = useState('');
  const query = useQuery({
    queryKey: ['task', taskId],
    queryFn: () => api<Detail>(`/tasks/${taskId}`),
    enabled: !!taskId,
  });
  const refresh = () => {
    void cache.invalidateQueries({ queryKey: ['task', taskId] });
    void cache.invalidateQueries({ queryKey: ['tasks'] });
    void cache.invalidateQueries({ queryKey: ['dashboard'] });
    void cache.invalidateQueries({ queryKey: ['projects'] });
    void cache.invalidateQueries({ queryKey: ['project'] });
  };
  const status = useMutation({
    mutationFn: (next: Status) =>
      api<Task>(`/tasks/${taskId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next, version: query.data?.task.version }),
      }),
    onSuccess: () => {
      refresh();
      toast.success('Task updated');
    },
    onError: (error) => {
      refresh();
      toast.error(error.message);
    },
  });
  const comment = useMutation({
    mutationFn: () => post(`/tasks/${taskId}/comments`, { body: body.trim() }),
    onSuccess: () => {
      setBody('');
      refresh();
      toast.success('Comment added');
    },
    onError: (error) => toast.error(error.message),
  });
  const task = query.data?.task;
  const actions = task
    ? user.role === 'manager'
      ? managerActions[task.status]
      : task.status === 'review'
        ? [
            { status: 'done' as const, label: 'Approve work' },
            { status: 'in_progress' as const, label: 'Request changes' },
          ]
        : []
    : [];
  return (
    <Dialog
      open={!!taskId}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
          setBody('');
        }
      }}
      title={task?.title ?? 'Task details'}
      description="Keep the conversation close to the work."
      wide
    >
      {query.isPending ? (
        <Loading />
      ) : query.error ? (
        <ErrorState message={query.error.message} retry={() => void query.refetch()} />
      ) : (
        task && (
          <>
            <div className="task-metadata">
              <span className={`pill pill-${task.status}`}>{statusLabels[task.status]}</span>
              <span className={`priority priority-${task.priority}`}>{task.priority} priority</span>
              <span>
                <CalendarDays size={15} />
                {formatDate(task.due_date)}
              </span>
            </div>
            <p className="task-description">{task.description || 'No description added yet.'}</p>
            {actions.length > 0 && (
              <div className="task-actions">
                {actions.map((action, index) => (
                  <Button
                    key={action.status}
                    variant={index ? 'secondary' : 'primary'}
                    disabled={status.isPending}
                    onClick={() => status.mutate(action.status)}
                  >
                    {action.status === 'done' ? <CheckCheck size={16} /> : <Check size={16} />}
                    {action.label}
                  </Button>
                ))}
              </div>
            )}
            {user.role === 'manager' && task.status === 'review' && (
              <p className="hint">
                Waiting for the client’s approval. Switch to client view in the demo to complete the
                review.
              </p>
            )}
            <div className="conversation">
              <h3>
                <MessageSquare size={17} />
                Conversation <span>{query.data.comments.length}</span>
              </h3>
              {query.data.comments.length === 0 && (
                <p className="muted">No comments yet. Start the conversation.</p>
              )}
              {query.data.comments.map((item) => (
                <div className="comment" key={item.id}>
                  <span className="avatar small">{initials(item.author)}</span>
                  <div>
                    <div className="comment-author">
                      <strong>{item.author}</strong>
                      <time>{formatDate(item.created_at)}</time>
                    </div>
                    <p>{item.body}</p>
                  </div>
                </div>
              ))}
              <form
                className="comment-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  comment.mutate();
                }}
              >
                <label className="sr-only" htmlFor="comment">
                  Your comment
                </label>
                <textarea
                  id="comment"
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  maxLength={3000}
                  placeholder="Share feedback or ask a question…"
                  rows={3}
                  required
                />
                <Button type="submit" size="small" disabled={!body.trim() || comment.isPending}>
                  <Send size={15} />
                  Send comment
                </Button>
              </form>
            </div>
            <details className="task-history">
              <summary>Activity history ({query.data.activity.length})</summary>
              {query.data.activity.map((item) => (
                <p key={item.id}>
                  <strong>{item.actor}</strong> {item.action}
                  <span>{formatDate(item.created_at)}</span>
                </p>
              ))}
            </details>
          </>
        )
      )}
    </Dialog>
  );
};
