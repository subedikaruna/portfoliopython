import { useEffect } from 'react';
import {
  createBrowserRouter, Outlet, RouterProvider, ScrollRestoration, useLocation, useRouteError,
} from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import { useData } from './hooks/useData';

/** Split each page into its own file, loaded before the transition to it starts. */
const page = (load) => async () => ({ Component: (await load()).default });

function Layout() {
  const { data: profile } = useData('profile/');
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [pathname, hash]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Navbar />
      <main id="main" tabIndex={-1}>
        <Outlet context={{ profile }} />
      </main>
      {!pathname.startsWith('/studio') && <Footer profile={profile} />}
      <ScrollRestoration />
    </>
  );
}

function ErrorPage() {
  const error = useRouteError();
  useEffect(() => console.error(error), [error]);
  return (
    <main className="message-page">
      <h1>This page did not load</h1>
      <p>A new version of the site may have just been published.</p>
      <button type="button" className="button" onClick={() => window.location.reload()}>Reload the page</button>
    </main>
  );
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <ErrorPage />,
    HydrateFallback: () => null,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/projects', lazy: page(() => import('./pages/ProjectsPage')) },
      { path: '/projects/:id', lazy: page(() => import('./pages/ProjectDetailPage')) },
      { path: '/blog', lazy: page(() => import('./pages/BlogPage')) },
      { path: '/blog/:slug', lazy: page(() => import('./pages/BlogDetailPage')) },
      { path: '/contact', lazy: page(() => import('./pages/ContactPage')) },
      {
        lazy: page(() => import('./journal/JournalGate')),
        children: [
          { path: '/journal', lazy: page(() => import('./journal/JournalPage')) },
          { path: '/journal/:slug', lazy: page(() => import('./journal/JournalEntryPage')) },
        ],
      },
      { path: '/studio/:section?', lazy: page(() => import('./studio/StudioPage')) },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
