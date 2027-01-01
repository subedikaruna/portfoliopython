import { Link } from 'react-router-dom';

const OTHER_PROFILES = [
  ['YouTube', 'https://www.youtube.com/@techwithkaruna'],
  ['Instagram', 'https://instagram.com/techwithkaruna'],
  ['Behance', 'https://www.behance.net/karunasubedi1'],
];

export default function Footer({ profile }) {
  const links = [
    ['GitHub', profile?.github_url || 'https://github.com/subedikaruna'],
    ['LinkedIn', profile?.linkedin_url || 'https://www.linkedin.com/in/karuna-subedi-63471b239/'],
    ...OTHER_PROFILES,
  ];
  return (
    <footer className="footer">
      <div className="wrap footer__inner">
        <ul className="footer__links">
          {links.map(([label, href]) => (
            <li key={label}><a href={href} target="_blank" rel="noreferrer me">{label}</a></li>
          ))}
        </ul>
        <p className="footer__small">
          © {new Date().getFullYear()} {profile?.name || 'Karuna Subedi'} <Link to="/studio">Studio</Link>
        </p>
      </div>
      <p className="footer__name" aria-hidden="true">{profile?.name || 'Karuna Subedi'}</p>
    </footer>
  );
}
