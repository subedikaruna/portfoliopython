import { useOutletContext } from 'react-router-dom';
import ContactSection from '../components/ContactSection';
import { usePageMeta } from '../hooks/usePageMeta';

export default function ContactPage() {
  const { profile } = useOutletContext();
  usePageMeta({ title: 'Contact', description: 'Write to Karuna Subedi about a project, a job, a collaboration or a question.' });
  return <ContactSection as="h1" email={profile?.email} />;
}
