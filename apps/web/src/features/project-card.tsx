import Link from 'next/link';
import { ArrowUpRight, CalendarDays, Layers } from 'lucide-react';
import type { Project } from '@/lib/types';
import { formatDate, initials } from '@/lib/utils';

export const ProjectCard = ({ project }: { project: Project }) => {
  const progress = project.total_tasks
    ? Math.round((project.completed_tasks / project.total_tasks) * 100)
    : 0;
  return (
    <Link className="project-card" href={`/projects/${project.id}`}>
      <div className="project-card-top">
        <span className={`project-icon ${project.color}`}>
          <Layers size={23} />
        </span>
        <ArrowUpRight size={18} className="card-arrow" />
      </div>
      <span className="project-company">{project.company}</span>
      <h3>{project.name}</h3>
      <p>{project.description || 'A fresh start. Let’s make something great.'}</p>
      <div className="progress-label">
        <span>Progress</span>
        <strong>{progress}%</strong>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label={`${project.name} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <span style={{ width: `${progress}%` }} />
      </div>
      <div className="project-card-footer">
        <span>
          <CalendarDays size={14} />
          {formatDate(project.due_date)}
        </span>
        <span className={`mini-avatar ${project.color}`}>{initials(project.company)}</span>
      </div>
    </Link>
  );
};
