const repo = (name) => `https://github.com/subedikaruna/${name}`;

/** The four planets, in the order the camera visits them. `orbit`, `radius` and
 *  `start` place each one on the orrery. Project facts come from the repositories. */
export const FIELDS = [
  {
    id: 'ai', name: 'Artificial intelligence', orbit: 6.7, radius: 0.92, start: 5.05, speed: 0.05,
    text: 'A chatbot that runs a language model on your own computer, with no cloud API or credits needed.',
    link: { label: 'Local AI chatbot', href: repo('ai-chat-bot') },
  },
  {
    id: 'ml', name: 'Machine learning', orbit: 5.1, radius: 0.74, start: 1.35, speed: 0.07,
    text: 'Models that estimate a goat’s weight from body measurements, then forecast how it will grow.',
    link: { label: 'Goat weight predictor', href: repo('weight-prediction-') },
  },
  {
    id: 'dl', name: 'Deep learning', orbit: 2.55, radius: 0.48, start: 3.5, speed: 0.14,
    text: 'A custom YOLO model that spots who is wearing a helmet, in photos and in video.',
    link: { label: 'Helmet detection', href: repo('helmet-prediction') },
  },
  {
    id: 'software', name: 'Software development', orbit: 3.85, radius: 0.6, start: 0.1, speed: 0.1,
    text: 'The rest of the product: React in front, Django or FastAPI behind, and a model in between.',
    link: { label: 'Student predictor app', href: repo('student-predictor-app') },
  },
];
