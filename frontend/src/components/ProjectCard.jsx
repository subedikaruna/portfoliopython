import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { shotFor } from '../shots';
import { splitTags } from '../text';
import Picture from './Picture';
import Tilt from './Tilt';

export default function ProjectCard({ project, eager }) {
  return (
    <article className="project">
      <Link to={`/projects/${project.id}`} className="project__link" viewTransition>
        <Tilt>
          <Picture src={project.image} spare={shotFor(project.github_url)} title={project.title} eager={eager} style={{ viewTransitionName: `project-${project.id}` }} />
        </Tilt>
        <h3>{project.title}</h3>
      </Link>
      <p className="clamp-3">{project.description}</p>
      <div className="project__foot">
        <span className="tags">{splitTags(project.tags).join(', ')}</span>
        {project.live_demo_url && (
          <a href={project.live_demo_url} target="_blank" rel="noreferrer" aria-label={`Live demo of ${project.title}`}>
            Live demo <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}
