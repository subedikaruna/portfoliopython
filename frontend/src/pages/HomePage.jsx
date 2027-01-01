import { Link, useOutletContext } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Avatar from '../components/Avatar';
import BlogCard from '../components/BlogCard';
import ContactForm from '../components/ContactForm';
import ProjectCard from '../components/ProjectCard';
import { Failed, Loading } from '../components/Status';
import { useData } from '../hooks/useData';
import { usePageMeta } from '../hooks/usePageMeta';
import { FIELDS } from '../scene/fields';
import OrreryStage from '../scene/OrreryStage';
import { splitTags } from '../text';

const featuredFirst = (items, count) => [...items].sort((a, b) => b.featured - a.featured).slice(0, count);

function FeaturedProjects() {
  const { data, error, loading, retry } = useData('projects/');
  if (data?.length === 0) return null;
  const featured = data?.filter((p) => p.featured) ?? [];
  const shown = (featured.length ? featured : data ?? []).slice(0, 3);
  return (
    <section className="section" aria-labelledby="projects-title">
      <div className="wrap">
        <div className="section__head">
          <h2 id="projects-title">Selected projects</h2>
          <Link to="/projects" className="more" viewTransition>All projects</Link>
        </div>
        {loading && <Loading label="Loading projects" />}
        {error && <Failed error={error} retry={retry} />}
        <div className="project-spread">
          {shown.map((project) => <ProjectCard key={project.id} project={project} />)}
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
        <section className="section section--ink" aria-labelledby="skills-title">
          <div className="wrap">
            <h2 id="skills-title">What I work with</h2>
            <dl className="skills">
              {data.skills.map((group) => (
                <div key={group.id}>
                  <dt>{group.name}</dt>
                  <dd>{splitTags(group.items).map((item) => <span key={item}>{item}</span>)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}
      {data.journey.length > 0 && (
        <section className="section" aria-labelledby="journey-title">
          <div className="wrap journey">
            <h2 id="journey-title">How I got here</h2>
            <ol>
              {data.journey.map((item) => (
                <li key={item.id}>
                  <span className="journey__period">{item.period}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    {item.link && (
                      <a href={item.link} target="_blank" rel="noreferrer">See the work <ArrowUpRight size={15} aria-hidden="true" /></a>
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
    <section className="section section--rule" aria-labelledby="posts-title">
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
      <OrreryStage title={<h1>Karuna <br />Subedi</h1>}>
        <section className="stop stop--hero">
          <div className="hero__text">
            <p className="hero__tagline">{profile?.tagline || 'Computer science graduate working in AI, machine learning and software'}</p>
            <div className="actions">
              <Link to="/projects" className="button" viewTransition>See my projects</Link>
              <a href="#contact" className="button button--quiet">Write to me</a>
            </div>
          </div>
        </section>
        {FIELDS.map((field) => (
          <section className="stop" id={field.id} key={field.id}>
            <div className="stop__text">
              <h2>{field.name}</h2>
              <p>{field.text}</p>
              <a href={field.link.href} target="_blank" rel="noreferrer">
                {field.link.label} <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </div>
          </section>
        ))}
      </OrreryStage>

      <section className="about" aria-labelledby="about-title">
        <div className="wrap about__inner">
          <div className="about__text">
            <h2 id="about-title">Hello, I’m Karuna</h2>
            <p className="about__bio">
              {profile?.bio || 'I build AI-driven web apps with FastAPI, Django and Google’s Gemini SDK, and real-time computer vision models with YOLO, OpenCV and PyTorch.'}
            </p>
            <p>
              I have always been fascinated by the stars, the moon and the planets. That is why there is an orrery,
              a mechanical model of the solar system, at the top of this page. Each planet is one of the fields I work in.
            </p>
          </div>
          <Avatar />
        </div>
      </section>

      <FeaturedProjects />
      <SkillsAndJourney />
      <LatestPosts />

      <section className="section section--ground" id="contact" aria-labelledby="contact-title">
        <div className="wrap contact">
          <div>
            <h2 id="contact-title">Write to me</h2>
            <p>About a project, a job, a collaboration or a question. Your message goes straight to my inbox.</p>
          </div>
          <ContactForm />
        </div>
      </section>
    </>
  );
}
