// What each studio section edits. The forms and lists are generated from this.
const yes = (name, label, hint, initial = false) => ({ name, label, hint, type: 'bool', initial });
const order = { name: 'sort_order', label: 'Position', hint: 'Lower numbers come first.', type: 'number', initial: 0 };

const blogSections = [1, 2, 3, 4, 5, 6].map((n) => ({
  legend: n === 1 ? 'Section 1' : `Section ${n} (optional)`,
  collapsed: n > 1,
  fields: [
    { name: `headline_${n}`, label: 'Headline', max: 255, required: n === 1 },
    { name: `description_${n}`, label: 'Text', type: 'long', required: n === 1 },
    { name: `image_${n}`, label: 'Image', type: 'image' },
  ],
}));

export const RESOURCES = {
  projects: {
    label: 'Projects', one: 'project', title: 'title', public: (item) => `/projects/${item.id}`,
    status: (item) => [item.published ? 'Published' : 'Archived', item.featured && 'Featured'],
    groups: [{
      fields: [
        { name: 'title', label: 'Title', max: 200, required: true },
        { name: 'description', label: 'Description', type: 'long', required: true },
        { name: 'tags', label: 'Built with', hint: 'Separate with commas.', max: 200, required: true },
        { name: 'image', label: 'Main image', type: 'image', hint: 'Without one, a screenshot of the live demo is used.' },
        { name: 'live_demo_url', label: 'Live demo link', type: 'url' },
        { name: 'github_url', label: 'GitHub link', type: 'url' },
        yes('featured', 'Feature on the homepage', 'The first three featured projects are shown.'),
        yes('published', 'Published', 'Untick to archive it.', true),
        order,
      ],
    }],
  },
  blogs: {
    label: 'Blog', one: 'post', title: 'title', public: (item) => `/blog/${item.slug}`,
    status: (item) => [item.published ? 'Published' : 'Draft', item.featured && 'Featured'],
    groups: [
      {
        fields: [
          { name: 'title', label: 'Title', max: 255, required: true },
          { name: 'excerpt', label: 'Summary', hint: 'Shown in lists and link previews.', max: 300 },
          { name: 'category', label: 'Category', max: 60 },
          { name: 'tags', label: 'Tags', hint: 'Separate with commas.', max: 200 },
          { name: 'cover_image', label: 'Cover image', type: 'image' },
          { name: 'published_at', label: 'Publication date', type: 'date', hint: 'A future date hides the post until then.' },
          yes('featured', 'Lead story', 'Shown first on the blog and the homepage.'),
          yes('published', 'Published', '', true),
        ],
      },
      ...blogSections,
    ],
  },
  journal: {
    label: 'Journal', one: 'entry', title: 'title', public: (item) => `/journal/${item.slug}`,
    status: (item) => [item.published ? 'Published' : 'Draft'],
    groups: [{
      fields: [
        { name: 'title', label: 'Title', max: 200, required: true },
        { name: 'description', label: 'Short description', max: 300 },
        { name: 'body', label: 'Entry', type: 'journal', required: true, hint: '**bold**, _italic_, ## heading, > quote, - list' },
        { name: 'cover', label: 'Cover image', type: 'journal-image' },
        { name: 'tags', label: 'Tags', hint: 'Separate with commas.', max: 200 },
        { name: 'published_at', label: 'Date', type: 'date', required: true, initial: 'today', hint: 'A future date hides the entry until then.' },
        yes('published', 'Published', 'Visible to your readers.'),
      ],
    }],
  },
  readers: {
    label: 'Journal readers', one: 'reader', title: 'email', status: (item) => [item.note], remove: 'Remove',
    intro: 'Only these Google accounts can open the journal. Removing someone locks them out straight away.',
    empty: 'Nobody else can read the journal yet.',
    groups: [{
      fields: [
        { name: 'email', label: 'Gmail address', type: 'email', required: true },
        { name: 'note', label: 'Note to yourself', max: 120 },
      ],
    }],
  },
  profile: {
    label: 'Profile', one: 'profile', title: 'name', single: true, status: (item) => [item.tagline],
    groups: [{
      fields: [
        { name: 'name', label: 'Name', max: 100, required: true },
        { name: 'tagline', label: 'Introduction', hint: 'The line under your name on the homepage.', max: 255, required: true },
        { name: 'bio', label: 'About me', type: 'long', required: true },
        { name: 'email', label: 'Public email', type: 'email', hint: 'Shown on the contact page. Leave empty to hide it.' },
        { name: 'github_url', label: 'GitHub link', type: 'url' },
        { name: 'linkedin_url', label: 'LinkedIn link', type: 'url' },
      ],
    }],
  },
  skills: {
    label: 'Skills', one: 'skill group', title: 'name', status: (item) => [item.items],
    groups: [{
      fields: [
        { name: 'name', label: 'Group', max: 80, required: true },
        { name: 'items', label: 'Skills', hint: 'Separate with commas.', max: 400, required: true },
        order,
      ],
    }],
  },
  journey: {
    label: 'Journey', one: 'milestone', title: 'title', status: (item) => [item.period],
    groups: [{
      fields: [
        { name: 'period', label: 'When', hint: 'For example 2024, or 2021 to 2025.', max: 60, required: true },
        { name: 'title', label: 'Title', max: 160, required: true },
        { name: 'description', label: 'Description', type: 'long' },
        { name: 'link', label: 'Link', type: 'url' },
        order,
      ],
    }],
  },
};

export const SECTIONS = ['messages', ...Object.keys(RESOURCES)];
