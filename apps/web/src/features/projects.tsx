'use client';
import { useDeferredValue, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Plus, Search } from 'lucide-react';
import { api } from '@/lib/api';
import type { ProjectPage } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Empty, ErrorState, Loading } from '@/components/ui/states';
import { ProjectCard } from './project-card';
import { NewProject } from './project-forms';
import { useSession } from './session';

export const Projects = () => {
  const { user } = useSession();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const query = useQuery({
    queryKey: ['projects', deferredSearch, page],
    queryFn: () =>
      api<ProjectPage>(`/projects?search=${encodeURIComponent(deferredSearch)}&page=${page}`),
    placeholderData: keepPreviousData,
  });
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">A HOME FOR EVERY PROJECT</div>
          <h1>
            Good work starts here<span className="heading-dot">.</span>
          </h1>
          <p>All the moving pieces. One clear picture.</p>
        </div>
        {user.role === 'manager' && (
          <Button onClick={() => setOpen(true)}>
            <Plus size={17} />
            New project
          </Button>
        )}
      </div>
      <div className="projects-toolbar">
        <h2>
          All projects <span className="count-badge">{query.data?.total ?? 0}</span>
        </h2>
        <div className="search-input">
          <Search size={18} />
          <input
            aria-label="Search projects"
            placeholder="Search projects or companies…"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>
      {query.isPending ? (
        <Loading />
      ) : query.error ? (
        <ErrorState message={query.error.message} retry={() => void query.refetch()} />
      ) : query.data.items.length ? (
        <>
          <div className="project-grid all-projects" aria-busy={query.isFetching}>
            {query.data.items.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
          <div className="pagination">
            <span>
              Showing {(page - 1) * 6 + 1}–{Math.min(page * 6, query.data.total)} of{' '}
              {query.data.total}
            </span>
            <div>
              <Button
                variant="secondary"
                size="small"
                disabled={page === 1 || query.isPlaceholderData}
                onClick={() => setPage((n) => n - 1)}
              >
                <ArrowLeft size={15} />
                Previous
              </Button>
              <Button
                variant="secondary"
                size="small"
                disabled={page * 6 >= query.data.total || query.isPlaceholderData}
                onClick={() => setPage((n) => n + 1)}
              >
                Next
                <ArrowRight size={15} />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <Empty
          title={search ? 'No matching projects' : 'Your next project belongs here'}
          description={
            search
              ? 'Try a different project or company name.'
              : 'Create your first project to get started.'
          }
        />
      )}
      <NewProject open={open} onOpenChange={setOpen} />
    </>
  );
};
