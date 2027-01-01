/** Screenshots of the apps running, by repository name. Used until the project has a picture or a live link. */
const SHOTS = { 'ai-chat-bot': 'chat', 'weight-prediction-': 'goat', 'helmet-prediction': 'helmet', 'student-predictor-app': 'student' };

const repoName = (url) => (url || '').replace(/(\.git)?\/*$/, '').split('/').pop().toLowerCase();

export function shotFor(url) {
  const shot = SHOTS[repoName(url)];
  return shot && `/art/shot-${shot}.webp`;
}

/** Where an app runs, for projects whose live link is not filled in in the studio. */
const LIVE = {
  'helmet-prediction': 'https://helmet-prediction-bqcwlf9mdrg27rzw97isjj.streamlit.app/',
  'ai-chat-bot': 'https://ai-chat-bot-ollama.streamlit.app/',
  'weight-prediction-': 'https://goatweightprediction.streamlit.app/',
  'student-predictor-app': 'https://student-predictor-app-two.vercel.app',
};

export const liveUrl = (project) => project.live_demo_url || LIVE[repoName(project.github_url)];

/** The code behind each post about a project, by post slug. Gives the post its picture and its GitHub link. */
const POST_REPOS = {
  'local-ai-chatbot-with-ollama': 'ai-chat-bot',
  'goat-weight-from-three-measurements': 'weight-prediction-',
  'helmet-detection-with-yolo': 'helmet-prediction',
  'student-result-predictor': 'student-predictor-app',
};

export const codeFor = (slug) => POST_REPOS[slug] && `https://github.com/subedikaruna/${POST_REPOS[slug]}`;
