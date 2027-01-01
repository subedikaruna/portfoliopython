import { Link, useOutletContext } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import BlogCard from '../components/BlogCard';
import ContactSection from '../components/ContactSection';
import Picture from '../components/Picture';
import Shelf from '../components/Shelf';
import SkillPile, { SkillKey } from '../components/SkillPile';
import { useData } from '../hooks/useData';
import { usePageMeta } from '../hooks/usePageMeta';
import OrbitStage from '../scene/OrbitStage';
import { splitTags } from '../text';

const featuredFirst = (items, count) => [...items].sort((a, b) => b.featured - a.featured).slice(0, count);

/** Words light up one after another as the paragraph is scrolled through. */
function Statement({ children }) {
  const words = children.split(/\s+/).filter(Boolean);
  return (
    <p className="statement" style={{ '--count': words.length }}>
      {words.map((word, i) => <span key={i} style={{ '--i': i }}>{word} </span>)}
    </p>
  );
}

/** Full-size cards that stack on top of each other while scrolling. */
function FeaturedProjects() {
  const { data } = useData('projects/');
  if (!data?.length) return null;
  const featured = data.filter((p) => p.featured);
  const shown = (featured.length ? featured : data).slice(0, 3);
  return (
    <section className="section" aria-labelledby="projects-title">
      <div className="wrap">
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
        <section className="skills" aria-labelledby="skills-title">
          <div className="wrap skills__head">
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
        <section className="section" aria-labelledby="journey-title">
          <div className="wrap">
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
    <section className="section section--close" aria-labelledby="posts-title">
      <div className="wrap">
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
      <OrbitStage>
        <p className="hero__tagline">{profile?.tagline || 'Computer science graduate working in AI, machine learning and software'}</p>
        <div className="actions">
          <Link to="/projects" className="button button--sun" viewTransition>See my projects</Link>
          <a href="#contact" className="button">Say hi</a>
        </div>
      </OrbitStage>

      <section className="about" aria-label="About me">
        <div className="wrap">
          <Statement>
            {profile?.bio || 'I build AI-driven web apps with FastAPI, Django and Google’s Gemini SDK, and real-time computer vision models with YOLO, OpenCV and PyTorch.'}
          </Statement>
          <p className="about__note">
            <span className="script">why the planets?</span>
            I have always been fascinated by the stars, the moon and the planets. So I put the four fields I work in into orbit.
          </p>
        </div>
      </section>

      <FeaturedProjects />
      <Shelf />
      <SkillsAndJourney />
      <LatestPosts />
      <ContactSection email={profile?.email} />
    </>
  );
}
