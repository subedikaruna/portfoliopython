import { useMemo, useState } from 'react';
import ProjectCard from '../components/ProjectCard';
import { Failed, Loading } from '../components/Status';
import { useData } from '../hooks/useData';
import { usePageMeta } from '../hooks/usePageMeta';
import { splitTags } from '../text';

export default function ProjectsPage() {
  const { data, error, loading, retry } = useData('projects/');
  const [tag, setTag] = useState('');
  usePageMeta({ title: 'Projects', description: 'Web applications, APIs and machine learning projects built by Karuna Subedi.' });

  const tags = useMemo(() => [...new Set((data ?? []).flatMap((p) => splitTags(p.tags)))].sort(), [data]);
  const shown = (data ?? []).filter((p) => !tag || splitTags(p.tags).includes(tag));

  return (
    <section className="section page-top page-fill">
      <div className="wrap">
        <div className="page-head">
          <h1>Projects</h1>
          {tags.length > 1 && (
            <label className="select">
              Built with
              <select value={tag} onChange={(e) => setTag(e.target.value)}>
                <option value="">anything</option>
                {tags.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
          )}
        </div>
        {loading && <Loading label="Loading projects" />}
        {error && <Failed error={error} retry={retry} />}
        {data?.length === 0 && <p className="status">No projects have been published yet.</p>}
        <div className="project-grid">
          {shown.map((project, i) => <ProjectCard key={project.id} project={project} eager={i < 2} />)}
        </div>
      </div>
    </section>
  );
}
