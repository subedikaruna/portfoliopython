const repo = (name) => `https://github.com/subedikaruna/${name}`;

/** The four planets that circle Karuna, in the order the page visits them.
 *  Project facts come from the repositories. */
export const FIELDS = [
  {
    id: 'ai', name: 'Artificial intelligence', bg: '#2b3cff', fg: '#ffffff',
    text: 'A chatbot that runs a language model on your own computer, with no cloud API or credits needed.',
    link: { label: 'Local AI chatbot', href: repo('ai-chat-bot') },
  },
  {
    id: 'ml', name: 'Machine learning', bg: '#ffc629', fg: '#0b0b12',
    text: 'Models that estimate a goat’s weight from body measurements, then forecast how it will grow.',
    link: { label: 'Goat weight predictor', href: repo('weight-prediction-') },
  },
  {
    id: 'dl', name: 'Deep learning', bg: '#0b0b12', fg: '#ffffff',
    text: 'A custom YOLO model that spots who is wearing a helmet, in photos and in video.',
    link: { label: 'Helmet detection', href: repo('helmet-prediction') },
  },
  {
    id: 'software', name: 'Software development', bg: '#ff9fd0', fg: '#0b0b12',
    text: 'The rest of the product: React in front, Django or FastAPI behind, and a model in between.',
    link: { label: 'Student predictor app', href: repo('student-predictor-app') },
  },
];
