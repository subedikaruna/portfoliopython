import { AppWindow, ArrowUpRight, ChartLine, MessageCircle, ScanEye } from 'lucide-react';
import { useData } from '../hooks/useData';
import { repoName, shotFor } from '../shots';
import Picture from './Picture';

/** Project facts come from the repositories. */
const FIELDS = [
  { name: 'Artificial intelligence', Icon: MessageCircle, text: 'A chatbot that runs a language model on your own computer, with no cloud API or credits needed.', label: 'Local AI chatbot', repo: 'ai-chat-bot' },
  { name: 'Machine learning', Icon: ChartLine, text: 'Models that estimate a goat’s weight from body measurements, then forecast how it will grow.', label: 'Goat weight predictor', repo: 'weight-prediction-' },
  { name: 'Deep learning', Icon: ScanEye, text: 'A custom YOLO model that spots who is wearing a helmet, in photos and in video.', label: 'Helmet detection', repo: 'helmet-prediction' },
  { name: 'Software development', Icon: AppWindow, text: 'The rest of the product: React in front, Django or FastAPI behind, and a model in between.', label: 'Student predictor app', repo: 'student-predictor-app' },
];

function Field({ field, project }) {
  const { name, Icon, text, label, repo } = field;
  return (
    <li>
      <a href={project?.live_demo_url || `https://github.com/subedikaruna/${repo}`} target="_blank" rel="noreferrer">
        <span className="fields__icon"><Icon aria-hidden="true" /></span>
        <h3>{name}</h3>
        <p>{text}</p>
        <span className="fields__link">{label} <ArrowUpRight size={16} aria-hidden="true" /></span>
        {/* With a live link in the studio, project.image is a fresh capture of that site. */}
        <div className="fields__shot"><Picture src={project?.image} spare={shotFor(repo)} title={label} /></div>
      </a>
    </li>
  );
}

export default function Fields() {
  const { data } = useData('projects/');
  return (
    <section className="wrap" aria-labelledby="fields-title">
      <h2 id="fields-title" className="fields__title">What I work on</h2>
      <ul className="fields">
        {FIELDS.map((field) => (
          <Field key={field.repo} field={field} project={data?.find((p) => repoName(p.github_url) === field.repo)} />
        ))}
      </ul>
    </section>
  );
}
