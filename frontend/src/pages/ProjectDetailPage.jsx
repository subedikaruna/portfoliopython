import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import Picture from '../components/Picture';
import { Failed, Loading } from '../components/Status';
import { useData } from '../hooks/useData';
import { usePageMeta } from '../hooks/usePageMeta';
import { shotFor } from '../shots';
import { splitTags } from '../text';
import NotFoundPage from './NotFoundPage';

function Meta({ project }) {
  usePageMeta({ title: project.title, description: project.description.slice(0, 160), image: project.image });
  return null;
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { data: project, error, loading, retry } = useData(`projects/${id}/`);

  if (loading) return <div className="page-top page-fill"><Loading label="Loading the project" /></div>;
  if (error?.status === 404) return <NotFoundPage title="That project is not here" to="/projects" label="See all projects" />;
  if (error) return <div className="page-top page-fill"><Failed error={error} retry={retry} /></div>;

  const shot = shotFor(project.github_url);
  return (
    <article className="section page-top detail">
      <Meta project={project} />
      <div className="wrap">
        <Link to="/projects" className="back" viewTransition><ArrowLeft size={16} aria-hidden="true" /> All projects</Link>
        <h1>{project.title}</h1>
        <Picture
          src={project.image}
          spare={shot}
          title={project.title}
          alt={`Screenshot of ${project.title}`}
          eager
          className={`detail__image${!project.image && shot ? ' detail__image--shot' : ''}`}
          style={{ viewTransitionName: `project-${project.id}` }}
        />
        <div className="detail__body">
          <p className="prose">{project.description}</p>
          <aside>
            {splitTags(project.tags).length > 0 && (
              <>
                <h2>Built with</h2>
                <ul>{splitTags(project.tags).map((tag) => <li key={tag}>{tag}</li>)}</ul>
              </>
            )}
            <div className="actions">
              {project.live_demo_url && (
                <a className="button" href={project.live_demo_url} target="_blank" rel="noreferrer">Live demo <ArrowUpRight size={16} aria-hidden="true" /></a>
              )}
              {project.github_url && (
                <a className="button button--quiet" href={project.github_url} target="_blank" rel="noreferrer">Source code <ArrowUpRight size={16} aria-hidden="true" /></a>
              )}
            </div>
          </aside>
        </div>
        {project.gallery?.length > 0 && (
          <div className="gallery">
            {project.gallery.map((item, i) => (
              <figure key={item.id}>
                <a href={item.image} target="_blank" rel="noreferrer">
                  <img src={item.image} alt={item.caption || `${project.title}, image ${i + 1}`} loading="lazy" />
                </a>
                {item.caption && <figcaption>{item.caption}</figcaption>}
              </figure>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
