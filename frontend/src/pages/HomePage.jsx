import { Link, useOutletContext } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import BlogCard from '../components/BlogCard';
import ContactSection from '../components/ContactSection';
import Fields from '../components/Fields';
import Hero from '../components/Hero';
import Picture from '../components/Picture';
import Shelf from '../components/Shelf';
import SkillPile, { SkillKey } from '../components/SkillPile';
import { useData } from '../hooks/useData';
import { usePageMeta } from '../hooks/usePageMeta';
import { shotFor } from '../shots';
import { splitTags } from '../text';

const featuredFirst = (items, count) => [...items].sort((a, b) => b.featured - a.featured).slice(0, count);

/** Full-size cards that stack on top of each other while scrolling. */
function FeaturedProjects() {
  const { data } = useData('projects/');
  // The ones with a built-in screenshot are already in "What I work on", just above.
  const others = (data ?? []).filter((p) => !shotFor(p.github_url));
  if (!others.length) return null;
  const featured = others.filter((p) => p.featured);
  const shown = (featured.length ? featured : others).slice(0, 3);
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
              <Link to={`/projects/${project.id}`} viewTransition>
                <div>
                  <h3>{project.title}</h3>
                  <p className="clamp-3">{project.description}</p>
                  <span className="deck__tags">{splitTags(project.tags).join(', ')}</span>
                </div>
                <Picture src={project.image} title={project.title} style={{ viewTransitionName: `project-${project.id}` }} />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function SkillsAndJourney() {
  const { data } = useData('about/');
  if (!data) return null;
  return (
    <>
      {data.skills.length > 0 && (
        <section className="wrap skills" id="skills" aria-labelledby="skills-title">
          <div className="skills__head">
            <h2 id="skills-title">My toolbox</h2>
            <div>
              <p className="script">go on, throw them around</p>
              <SkillKey groups={data.skills} />
            </div>
          </div>
          <SkillPile groups={data.skills} />
        </section>
      )}
      {data.journey.length > 0 && (
        <section className="wrap" aria-labelledby="journey-title">
          <div>
            <h2 id="journey-title">How I got here</h2>
            <ol className="journey">
              {data.journey.map((item) => (
                <li key={item.id}>
                  <span className="journey__period">{item.period}</span>
                  <h3>{item.title}</h3>
                  <div>
                    <p>{item.description}</p>
                    {item.link && (
                      <a href={item.link} target="_blank" rel="noreferrer">See the work <ArrowUpRight size={16} aria-hidden="true" /></a>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
    </>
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
        <Fields />
        <FeaturedProjects />
        <Shelf />
        <SkillsAndJourney />
        <LatestPosts />
        <ContactSection email={profile?.email} />
      </div>
    </>
  );
}
