import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { liveUrl } from '../shots';

/** Opens the running app when there is one, and the project's own page when there is not. */
export default function ProjectLink({ project, children, ...rest }) {
  const live = liveUrl(project);
  if (live) return <a href={live} target="_blank" rel="noreferrer" {...rest}>{children}</a>;
  return <Link to={`/projects/${project.id}`} viewTransition {...rest}>{children}</Link>;
}

export function ProjectAction({ project }) {
  return liveUrl(project)
    ? <span className="project__go">Open the live app <ArrowUpRight size={16} aria-hidden="true" /></span>
    : <span className="project__go">See the project</span>;
}
