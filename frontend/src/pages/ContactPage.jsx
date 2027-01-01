import { useOutletContext } from 'react-router-dom';
import ContactForm from '../components/ContactForm';
import { usePageMeta } from '../hooks/usePageMeta';

export default function ContactPage() {
  const { profile } = useOutletContext();
  usePageMeta({ title: 'Contact', description: 'Write to Karuna Subedi about a project, a job, a collaboration or a question.' });
  return (
    <section className="section section--ground page-top page-fill">
      <div className="wrap contact">
        <div>
          <h1>Write to me</h1>
          <p>About a project, a job, a collaboration or a question. Your message goes straight to my inbox.</p>
          {profile?.email && <p>You can also email me at <a href={`mailto:${profile.email}`}>{profile.email}</a>.</p>}
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
