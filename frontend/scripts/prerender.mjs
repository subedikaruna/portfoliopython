// Runs after `vite build`. Writes an HTML file per page with its own title, description
// and preview image, for search engines and link previews that do not run JavaScript,
// then writes the sitemap. If the API is unreachable the build still succeeds and those
// pages fall back to the general tags until the next build.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { loadEnv } from 'vite';

const SITE = 'https://www.karunasubedi.com.np';
const DIST = path.resolve('dist');
const env = loadEnv('production', process.cwd(), 'VITE_');
const API = (env.VITE_API_BASE_URL || 'https://api.karunasubedi.com.np').replace(/\/+$/, '').replace(/\/api$/, '');

const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const shorten = (text) => {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  return flat.length > 160 ? `${flat.slice(0, 157).trimEnd()}...` : flat;
};

async function load(name) {
  try {
    // A sleeping free-tier server can take most of a minute to wake up.
    const response = await fetch(`${API}/api/${name}/`, { signal: AbortSignal.timeout(75_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    console.warn(`prerender: skipping ${name} (${error.message})`);
    return [];
  }
}

const template = await readFile(path.join(DIST, 'index.html'), 'utf8');

function set(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`prerender: index.html no longer contains ${pattern}`);
  return html.replace(pattern, (_, before, after) => before + escape(value) + after);
}

async function write({ url, title, description, image, type = 'website', noindex = false }) {
  let html = template;
  html = set(html, /(<title>)[^<]*(<\/title>)/, title);
  html = set(html, /(<meta name="description" content=")[^"]*(")/, description);
  html = set(html, /(<link rel="canonical" href=")[^"]*(")/, SITE + url);
  html = set(html, /(<meta name="robots" content=")[^"]*(")/, noindex ? 'noindex, nofollow' : 'index, follow');
  html = set(html, /(<meta property="og:type" content=")[^"]*(")/, type);
  html = set(html, /(<meta property="og:title" content=")[^"]*(")/, title);
  html = set(html, /(<meta property="og:description" content=")[^"]*(")/, description);
  html = set(html, /(<meta property="og:url" content=")[^"]*(")/, SITE + url);
  if (image) html = set(html, /(<meta property="og:image" content=")[^"]*(")/, image);
  const folder = path.join(DIST, url);
  if (!folder.startsWith(DIST)) throw new Error(`prerender: unsafe path ${url}`);
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, 'index.html'), html);
}

const [projects, blogs] = await Promise.all([load('projects'), load('blogs')]);

const pages = [
  { url: '/projects', title: 'Projects | Karuna Subedi', description: 'Web applications, APIs and machine learning projects built by Karuna Subedi.' },
  { url: '/blog', title: 'Blog | Karuna Subedi', description: 'Articles and notes by Karuna Subedi on AI, machine learning and building software.' },
  { url: '/contact', title: 'Contact | Karuna Subedi', description: 'Write to Karuna Subedi about a project, a job, a collaboration or a question.' },
  ...projects.map((p) => ({
    url: `/projects/${Number(p.id)}`, title: `${p.title} | Karuna Subedi`, description: shorten(p.description), image: p.image,
  })),
  ...blogs.map((b) => ({
    url: `/blog/${encodeURIComponent(b.slug)}`, title: `${b.title} | Karuna Subedi`, type: 'article',
    description: shorten(b.excerpt || b.description_1), image: b.cover_image, date: b.published_at,
  })),
];
await Promise.all(pages.map(write));
await write({ url: '/journal', title: 'Personal Journal | Karuna Subedi', description: 'A private journal for invited readers.', noindex: true });
await write({ url: '/studio', title: 'Studio | Karuna Subedi', description: 'Site management.', noindex: true });

const entries = [{ url: '/' }, ...pages].map(({ url, date }) => (
  `  <url><loc>${SITE}${url}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`
));
await writeFile(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`);
console.log(`prerender: wrote ${pages.length + 2} pages and the sitemap`);
