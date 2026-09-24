'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { api, post } from '@/lib/api';
import type { Project, User } from '@/lib/types';
import { dueIn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';

const projectSchema = z.object({
  name: z.string().trim().min(1, 'Add a project name.').max(120),
  company: z.string().trim().min(1, 'Add a company.').max(100),
  description: z.string().max(3000),
  client_id: z.string().min(1, 'Choose a client.'),
  due_date: z.string().min(1, 'Choose a due date.'),
});
export const NewProject = ({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const cache = useQueryClient();
  const router = useRouter();
  const form = useForm<z.infer<typeof projectSchema>>({
    resolver: zodResolver(projectSchema),
    defaultValues: { name: '', company: '', description: '', client_id: '', due_date: dueIn(14) },
  });
  const clients = useQuery({
    queryKey: ['clients'],
    queryFn: () => api<User[]>('/clients'),
    enabled: open,
  });
  const create = useMutation({
    mutationFn: (values: z.infer<typeof projectSchema>) => post<Project>('/projects', values),
    onSuccess: (project) => {
      void cache.invalidateQueries({ queryKey: ['projects'] });
      void cache.invalidateQueries({ queryKey: ['dashboard'] });
      form.reset();
      onOpenChange(false);
      router.push(`/projects/${project.id}`);
      toast.success('Project created');
    },
    onError: (error) => toast.error(error.message),
  });
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Start a new project"
      description="Set the direction. Bring your client along."
    >
      <form className="stack-form" onSubmit={form.handleSubmit((values) => create.mutate(values))}>
        <label>
          Project name
          <input placeholder="e.g. Website redesign" {...form.register('name')} />
        </label>
        <label>
          Company
          <input placeholder="e.g. Acme Studio" {...form.register('company')} />
        </label>
        <div className="form-columns">
          <label>
            Client
            <select aria-label="Client" {...form.register('client_id')}>
              <option value="">Choose a client</option>
              {clients.data?.map((client) => (
                <option value={client.id} key={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Due date
            <input type="date" {...form.register('due_date')} />
          </label>
        </div>
        <label>
          Description
          <textarea
            rows={3}
            placeholder="What are we working toward?"
            {...form.register('description')}
          />
        </label>
        {Object.entries(form.formState.errors).map(([key, error]) => (
          <p className="field-error" key={key}>
            {error.message}
          </p>
        ))}
        {clients.error && (
          <p role="alert" className="field-error">
            {clients.error.message}
          </p>
        )}
        <div className="form-actions">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={create.isPending || !clients.data?.length} type="submit">
            {create.isPending ? 'Creating…' : 'Create project'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
const taskSchema = z.object({
  title: z.string().trim().min(1, 'Add a task title.').max(160),
  description: z.string().max(5000),
  priority: z.enum(['low', 'medium', 'high']),
  due_date: z.string().min(1, 'Choose a due date.'),
});
export const NewTask = ({
  open,
  onOpenChange,
  projectId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}) => {
  const cache = useQueryClient();
  const form = useForm<z.infer<typeof taskSchema>>({
    resolver: zodResolver(taskSchema),
    defaultValues: { title: '', description: '', priority: 'medium', due_date: dueIn(7) },
  });
  const create = useMutation({
    mutationFn: (values: z.infer<typeof taskSchema>) =>
      post(`/projects/${projectId}/tasks`, values),
    onSuccess: () => {
      for (const key of ['tasks', 'project', 'projects', 'dashboard'])
        void cache.invalidateQueries({ queryKey: [key] });
      form.reset();
      onOpenChange(false);
      toast.success('Request added');
    },
    onError: (error) => toast.error(error.message),
  });
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add a request"
      description="A little context goes a long way."
    >
      <form className="stack-form" onSubmit={form.handleSubmit((values) => create.mutate(values))}>
        <label>
          Title
          <input placeholder="What needs to happen?" {...form.register('title')} />
        </label>
        <label>
          Description
          <textarea
            rows={4}
            placeholder="Share the details and what a good result looks like…"
            {...form.register('description')}
          />
        </label>
        <div className="form-columns">
          <label>
            Priority
            <select aria-label="Priority" {...form.register('priority')}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label>
            Due date
            <input type="date" {...form.register('due_date')} />
          </label>
        </div>
        {Object.entries(form.formState.errors).map(([key, error]) => (
          <p className="field-error" key={key}>
            {error.message}
          </p>
        ))}
        <div className="form-actions">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={create.isPending} type="submit">
            {create.isPending ? 'Adding…' : 'Add request'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
