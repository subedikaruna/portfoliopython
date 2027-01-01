import { Link } from 'react-router-dom';
import { liveUrl, shotFor } from '../shots';
import { splitTags } from '../text';
import Picture from './Picture';
import ProjectLink, { ProjectAction } from './ProjectLink';
import Tilt from './Tilt';

export default function ProjectCard({ project, eager }) {
  return (
    <article className="project">
      <ProjectLink project={project} className="project__link">
        <Tilt>
          <Picture src={project.image} spare={shotFor(project.github_url)} title={project.title} eager={eager} style={{ viewTransitionName: `project-${project.id}` }} />
        </Tilt>
        <h3>{project.title}</h3>
        <ProjectAction project={project} />
      </ProjectLink>
      <p className="clamp-3">{project.description}</p>
      <div className="project__foot">
        <span className="tags">{splitTags(project.tags).join(', ')}</span>
        {liveUrl(project) && <Link to={`/projects/${project.id}`} viewTransition aria-label={`Details of ${project.title}`}>Details</Link>}
      </div>
    </article>
  );
}
