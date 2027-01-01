import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import BlogCard from '../components/BlogCard';
import { Failed, Loading } from '../components/Status';
import { useData } from '../hooks/useData';
import { usePageMeta } from '../hooks/usePageMeta';

const searchable = (post) => [
  post.title, post.excerpt, post.category, post.tags,
  ...[1, 2, 3, 4, 5, 6].flatMap((n) => [post[`headline_${n}`], post[`description_${n}`]]),
].filter(Boolean).join(' ').toLowerCase();

export default function BlogPage() {
  const { data, error, loading, retry } = useData('blogs/');
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const category = params.get('category') || '';
  usePageMeta({ title: 'Blog', description: 'Articles and notes by Karuna Subedi on AI, machine learning and building software.' });

  const categories = useMemo(() => [...new Set((data ?? []).map((p) => p.category).filter(Boolean))].sort(), [data]);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const filtering = words.length > 0 || category;
  const found = (data ?? []).filter((post) => (!category || post.category === category)
    && words.every((word) => searchable(post).includes(word)));
  const lead = filtering ? null : found.find((post) => post.featured) ?? found[0];
  const rest = found.filter((post) => post !== lead);

  return (
    <section className="section page-top page-fill">
      <div className="wrap">
        <div className="page-head">
          <h1>Blog</h1>
          {data?.length > 1 && (
            <div className="filters">
              <label className="search">
                <span className="sr-only">Search posts</span>
                <input type="search" placeholder="Search posts" value={query} onChange={(e) => setQuery(e.target.value)} />
              </label>
              {categories.length > 0 && (
                <label className="select">
                  <span className="sr-only">Category</span>
                  <select value={category} onChange={(e) => setParams(e.target.value ? { category: e.target.value } : {}, { replace: true })}>
                    <option value="">All categories</option>
                    {categories.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
              )}
            </div>
          )}
        </div>
        {loading && <Loading label="Loading posts" />}
        {error && <Failed error={error} retry={retry} />}
        {data?.length === 0 && <p className="status">No posts have been published yet.</p>}
        {lead && <BlogCard blog={lead} lead />}
        <div className="posts">{rest.map((blog) => <BlogCard key={blog.id} blog={blog} />)}</div>
        {data?.length > 0 && found.length === 0 && (
          <div className="status" role="status">
            <p>No posts match that.</p>
            <button type="button" className="button button--quiet" onClick={() => { setQuery(''); setParams({}, { replace: true }); }}>Show all posts</button>
          </div>
        )}
      </div>
    </section>
  );
}
