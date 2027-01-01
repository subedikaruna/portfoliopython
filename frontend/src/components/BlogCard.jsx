import { Link } from 'react-router-dom';
import { codeFor, shotFor } from '../shots';
import { blogSummary, formatDate } from '../text';
import Picture from './Picture';

export function BlogMeta({ blog }) {
  return (
    <p className="meta">
      {blog.category && <span className="meta__category">{blog.category}</span>}
      <time dateTime={blog.published_at}>{formatDate(blog.published_at, 'short')}</time>
      <span>{blog.reading_minutes} min read</span>
    </p>
  );
}

export default function BlogCard({ blog, lead = false }) {
  const shot = shotFor(codeFor(blog.slug));
  return (
    <article className={`post${lead ? ' post--lead' : ''}`}>
      <Link to={`/blog/${blog.slug}`} viewTransition>
        {(lead || blog.cover_image || shot) && (
          <Picture src={blog.cover_image} spare={shot} title={blog.title} eager={lead} style={{ viewTransitionName: `post-${blog.id}` }} />
        )}
        <div className="post__text">
          <BlogMeta blog={blog} />
          <h3>{blog.title}</h3>
          <p className="clamp-3">{blogSummary(blog)}</p>
        </div>
      </Link>
    </article>
  );
}
