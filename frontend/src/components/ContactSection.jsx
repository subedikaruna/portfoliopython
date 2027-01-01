import Avatar from './Avatar';
import ContactForm from './ContactForm';

/** Karuna leaning over the top edge of the letter. */
export default function ContactSection({ as: Heading = 'h2', email }) {
  return (
    <section className={`contact-section${Heading === 'h1' ? ' page-top' : ''}`} id="contact" aria-labelledby="contact-title">
      <div className="wrap contact">
        <div className="contact__intro">
          <Heading id="contact-title">Say hi</Heading>
          <p>About a project, a job, a collaboration or a question. Your message goes straight to my inbox.</p>
          {email && <p>Or email me at <a href={`mailto:${email}`}>{email}</a>.</p>}
        </div>
        <div className="contact__letter">
          <Avatar />
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
