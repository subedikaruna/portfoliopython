import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BlogMeta } from '../components/BlogCard';
import Picture from '../components/Picture';
import { Failed, Loading } from '../components/Status';
import { useData } from '../hooks/useData';
import { usePageMeta } from '../hooks/usePageMeta';
import { codeFor, shotFor } from '../shots';
import { blogSummary } from '../text';
import NotFoundPage from './NotFoundPage';

function Share({ title }) {
  const [copied, setCopied] = useState(false);
  const url = window.location.origin + window.location.pathname;
  const q = encodeURIComponent;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt('Copy this link', url);
    }
  };
  return (
    <div className="share">
      <h2>Share this post</h2>
      <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${q(url)}`} target="_blank" rel="noreferrer">LinkedIn</a>
      <a href={`https://x.com/intent/post?url=${q(url)}&text=${q(title)}`} target="_blank" rel="noreferrer">X</a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${q(url)}`} target="_blank" rel="noreferrer">Facebook</a>
      <button type="button" className="text-button" onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
    </div>
  );
}

function Article({ blog }) {
  const code = codeFor(blog.slug);
  const shot = shotFor(code);
  usePageMeta({ title: blog.title, description: blogSummary(blog).slice(0, 160), image: blog.cover_image });
  return (
    <article className="section page-top article">
      <div className="reading-progress" aria-hidden="true" />
      <div className="wrap article__head">
        <Link to="/blog" className="back" viewTransition><ArrowLeft size={16} aria-hidden="true" /> All posts</Link>
        <h1>{blog.title}</h1>
        <BlogMeta blog={blog} />
      </div>
      {(blog.cover_image || shot) && (
        <div className="wrap">
          <Picture src={blog.cover_image} spare={shot} title={blog.title} eager className={`article__cover${blog.cover_image ? '' : ' article__cover--shot'}`} style={{ viewTransitionName: `post-${blog.id}` }} />
        </div>
      )}
      <div className="article__body">
        {[1, 2, 3, 4, 5, 6].map((n) => {
          const [headline, text, image] = ['headline', 'description', 'image'].map((key) => blog[`${key}_${n}`]);
          if (!headline && !text && !image) return null;
          return (
            <section key={n}>
              {headline && <h2>{headline}</h2>}
              {image && <img src={image} alt={headline || ''} loading="lazy" />}
              {text && <p className="prose">{text}</p>}
            </section>
          );
        })}
        {code && <a href={code} target="_blank" rel="noreferrer" className="button article__code">See the code on GitHub</a>}
        <Share title={blog.title} />
      </div>
    </article>
  );
}

export default function BlogDetailPage() {
  const { slug } = useParams();
  const { data: blog, error, loading, retry } = useData(`blogs/${slug}/`);
  if (loading) return <div className="page-top page-fill"><Loading label="Loading the post" /></div>;
  if (error?.status === 404) return <NotFoundPage title="That post is not here" to="/blog" label="See all posts" />;
  if (error) return <div className="page-top page-fill"><Failed error={error} retry={retry} /></div>;
  return <Article key={slug} blog={blog} />;
}
