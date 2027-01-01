import { Link } from 'react-router-dom';
import { GithubMark, InstagramMark, LinkedinMark, YoutubeMark } from './BrandMarks';

export default function Footer({ profile }) {
  const social = [
    ['GitHub', profile?.github_url || 'https://github.com/subedikaruna', GithubMark],
    ['LinkedIn', profile?.linkedin_url || 'https://www.linkedin.com/in/karuna-subedi-63471b239/', LinkedinMark],
    ['YouTube', 'https://www.youtube.com/@techwithkaruna', YoutubeMark],
    ['Instagram', 'https://instagram.com/techwithkaruna', InstagramMark],
  ];
  return (
    <footer className="wrap footer">
      <div className="footer__social">
        {social.map(([label, href, Mark]) => <a key={label} href={href} target="_blank" rel="noreferrer me" aria-label={label}><Mark /></a>)}
      </div>
      <small>© {new Date().getFullYear()} {profile?.name || 'Karuna Subedi'} <Link to="/studio">Studio</Link></small>
    </footer>
  );
}
