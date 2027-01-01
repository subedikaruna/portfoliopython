export const splitTags = (tags) => (tags || '').split(',').map((tag) => tag.trim()).filter(Boolean);

/** Dates arrive as YYYY-MM-DD; read them as local days so they never slip to the day before. */
export function formatDate(value, month = 'long') {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric' });
}

export const blogSummary = (post) => post.excerpt || post.description_1;
