import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.tsx';

// Published static routes arrive as real HTML. Dynamic/account routes retain
// the regular client-rendered shell; they never contain a cached user's data.
export function mountApp(root: HTMLElement) {
  const app = <StrictMode><App /></StrictMode>;
  if (root.hasChildNodes()) hydrateRoot(root, app);
  else createRoot(root).render(app);
}
