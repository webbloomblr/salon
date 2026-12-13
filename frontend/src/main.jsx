import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import '@fontsource/barlow-condensed/latin-700.css';
import './style.css';
import App from './App.jsx';

const isAdmin = /^\/admin\/?$/.test(window.location.pathname);
const Admin = lazy(() => import('./Admin.jsx'));
if (isAdmin) {
  document.title = 'Owner dashboard | Hills Boy Cut';
  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex, nofollow';
  document.head.append(robots);
}

createRoot(document.getElementById('root')).render(
  <MotionConfig reducedMotion="user">
    {isAdmin ? <Suspense fallback={<main className="shell section">Loading dashboard…</main>}><Admin /></Suspense> : <App />}
  </MotionConfig>,
);
