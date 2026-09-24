export type Role = 'manager' | 'client';
export type Status = 'todo' | 'in_progress' | 'review' | 'done';
export type Priority = 'low' | 'medium' | 'high';
export type User = { id: string; name: string; email: string; role: Role };
export type Session = { user: User; workspace: string; is_demo: boolean };
export type Project = {
  id: string;
  name: string;
  company: string;
  description: string;
  color: string;
  client_id: string;
  due_date: string;
  total_tasks: number;
  completed_tasks: number;
  review_tasks: number;
};
export type Task = {
  id: string;
  project_id: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  due_date: string;
  version: number;
  created_at: string;
};
export type Activity = {
  id: string;
  project_id: string;
  task_id: string | null;
  actor: string;
  action: string;
  created_at: string;
};
export type Dashboard = { projects: Project[]; tasks: Task[]; activity: Activity[] };
export type ProjectPage = { items: Project[]; total: number; page: number; page_size: number };
export type TaskDetail = {
  task: Task;
  comments: { id: string; author: string; body: string; created_at: string }[];
  activity: Activity[];
};
export const statusLabels: Record<Status, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  review: 'In review',
  done: 'Done',
};
export const statusOrder: Status[] = ['todo', 'in_progress', 'review', 'done'];
