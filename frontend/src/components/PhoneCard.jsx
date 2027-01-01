import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Phone } from './HeroParts';

const repo = (name) => `https://github.com/subedikaruna/${name}`;

/** What each project does, in one line. Words in the middle get the wavy underline. */
const BUILDS = [
  { parts: ['Spots who’s ', 'wearing a helmet', '.'], note: 'Helmet detection, in photos and video', href: repo('helmet-prediction') },
  { parts: ['', 'Chats', ' on your own computer.'], note: 'Local AI chatbot, no cloud needed', href: repo('ai-chat-bot') },
  { parts: ['Guesses what a ', 'goat weighs', '.'], note: 'From its body measurements', href: repo('weight-prediction-') },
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
