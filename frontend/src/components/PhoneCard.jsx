import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { liveUrl } from '../shots';
import { Phone } from './HeroParts';

/** The live app, or the code when it is not online. */
const app = (name) => {
  const code = `https://github.com/subedikaruna/${name}`;
  return liveUrl({ github_url: code }) || code;
};

/** What each project does, in one line. Words in the middle get the wavy underline. */
const BUILDS = [
  { parts: ['Spots who’s ', 'wearing a helmet', '.'], note: 'Helmet detection, in photos and video', href: app('helmet-prediction') },
  { parts: ['', 'Chats', ' on your own computer.'], note: 'Local AI chatbot, no cloud needed', href: app('ai-chat-bot') },
  { parts: ['Guesses what a ', 'goat weighs', '.'], note: 'From its body measurements', href: app('weight-prediction-') },
];

export default function PhoneCard() {
  const [index, setIndex] = useState(0);
  const { parts, note, href } = BUILDS[index];
  return (
    <Phone>
      <div className="phone__top">
        <span className="tag">Things I built</span>
        <button type="button" onClick={() => setIndex((index + 1) % BUILDS.length)} aria-label="Show another project"><ArrowRight size={14} aria-hidden="true" /></button>
      </div>
      <div aria-live="polite">
        <a key={index} href={href} target="_blank" rel="noreferrer">{parts[0]}<u>{parts[1]}</u>{parts[2]}</a>
        <p>{note}</p>
      </div>
    </Phone>
  );
}
