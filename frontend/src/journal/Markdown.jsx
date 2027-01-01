import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import { journalImageUrl } from '../api';

// Journal images are written as ![caption](journal:<id>) and served only to signed-in readers.
const IMAGE = /^journal:([0-9a-f-]{36})$/i;
const transform = (url) => {
  const match = url.match(IMAGE);
  return match ? journalImageUrl(match[1]) : defaultUrlTransform(url);
};

/** Renders entry text. react-markdown never outputs raw HTML, so scripts cannot get in. */
export default function Markdown({ children, focusable = true }) {
  return (
    <ReactMarkdown
      urlTransform={transform}
      components={{
        a: ({ href, children: text }) => (
          <a href={href} target="_blank" rel="noreferrer" tabIndex={focusable ? undefined : -1}>{text}</a>
        ),
        // One heading level down, since the entry title is the page's h1.
        h1: ({ children: text }) => <h2>{text}</h2>,
      }}
    >
      {children}
    </ReactMarkdown>
  );
}
