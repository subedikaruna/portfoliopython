import { useRef } from 'react';
import { Download, Mail } from 'lucide-react';
import ContactForm from './ContactForm';

/** Put a PDF in src/cv and it becomes the download. Without one, the button asks for the CV through the form. */
const [cv] = Object.values(import.meta.glob('../cv/*.pdf', { eager: true, query: '?url', import: 'default' }));

/** A coral card in the look of the phone at the top of the page, next to the form. */
export default function ContactSection({ as: Heading = 'h2', email }) {
  const form = useRef(null);
  return (
    <section className={`wrap contact${Heading === 'h1' ? ' page-top' : ''}`} id="contact" aria-labelledby="contact-title">
      <div className="contact__card">
        <Heading id="contact-title">Say hi</Heading>
        <p>About a project, a job, a collaboration or a question. Your message goes straight to my inbox.</p>
        {email && <p>Or email me at <a href={`mailto:${email}`}>{email}</a>.</p>}
        {cv
          ? <a className="button contact__cv" href={cv} download="Karuna-Subedi-CV.pdf"><Download size={18} aria-hidden="true" />Download my CV</a>
          : <button type="button" className="button contact__cv" onClick={() => form.current.ask('Please send me your CV')}><Mail size={18} aria-hidden="true" />Request my CV</button>}
        <img src="/art/toy-rocket.webp" alt="" width="420" height="420" loading="lazy" />
      </div>
      <ContactForm handle={form} />
    </section>
  );
}
