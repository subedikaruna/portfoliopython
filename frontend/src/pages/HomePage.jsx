import { Link, useOutletContext } from 'react-router-dom';
import BlogCard from '../components/BlogCard';
import ContactSection from '../components/ContactSection';
import Hero from '../components/Hero';
import Picture from '../components/Picture';
import ProjectLink, { ProjectAction } from '../components/ProjectLink';
import Shelf from '../components/Shelf';
import { useData } from '../hooks/useData';
import { usePageMeta } from '../hooks/usePageMeta';
import { shotFor } from '../shots';
import { splitTags } from '../text';

const featuredFirst = (items, count) => [...items].sort((a, b) => b.featured - a.featured).slice(0, count);

/** Full-size cards that stack on top of each other while scrolling. */
function FeaturedProjects() {
  const { data } = useData('projects/');
  if (!data?.length) return null;
  const featured = data.filter((p) => p.featured);
  const shown = (featured.length ? featured : data).slice(0, 4);
  return (
    <section className="wrap" aria-labelledby="projects-title">
      <div>
        <div className="section__head">
          <h2 id="projects-title">Selected projects</h2>
          <Link to="/projects" className="more" viewTransition>All projects</Link>
        </div>
        <div className="deck">
          {shown.map((project, i) => (
            <article key={project.id} className={`deck__card deck__card--${i}`} style={{ '--i': i }}>
              <ProjectLink project={project}>
                <div>
                  <h3>{project.title}</h3>
                  <p className="clamp-3">{project.description}</p>
                  <ProjectAction project={project} />
                  <span className="deck__tags">{splitTags(project.tags).join(', ')}</span>
                </div>
                <Picture src={project.image} spare={shotFor(project.github_url)} title={project.title} style={{ viewTransitionName: `project-${project.id}` }} />
              </ProjectLink>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function LatestPosts() {
  const { data } = useData('blogs/');
  if (!data?.length) return null;
  return (
    <section className="wrap" aria-labelledby="posts-title">
      <div>
        <div className="section__head">
          <h2 id="posts-title">From the blog</h2>
          <Link to="/blog" className="more" viewTransition>All posts</Link>
        </div>
        <div className="posts">{featuredFirst(data, 3).map((blog) => <BlogCard key={blog.id} blog={blog} />)}</div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { profile } = useOutletContext();
  usePageMeta({
    description: 'Karuna Subedi is a computer science graduate working in artificial intelligence, machine learning, deep learning and software development.',
  });

  return (
    <>
      <Hero profile={profile} />

      <div className="sections">
        <FeaturedProjects />
        <Shelf />
        <LatestPosts />
        <ContactSection email={profile?.email} />
      </div>
    </>
  );
}
