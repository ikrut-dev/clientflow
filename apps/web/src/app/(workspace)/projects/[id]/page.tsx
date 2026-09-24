import { ProjectDetail } from '@/features/project-detail';
export const metadata = { title: 'Project' };
const ProjectPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  return <ProjectDetail id={id} />;
};
export default ProjectPage;
