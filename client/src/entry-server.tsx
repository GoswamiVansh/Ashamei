import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AppContent } from './App';
import Home from './pages/Home';
import About from './pages/About';
import Programs from './pages/Programs';
import ProgramDetail from './pages/ProgramDetail';
import GetInvolved from './pages/GetInvolved';
import Blogs from './pages/Blogs';
import { publicPageMetadata } from './utils/seo';

export { normalizeSiteOrigin, pageMetadata, publicPageMetadata } from './utils/seo';

/** Render the actual application, waiting for its route's lazy modules. */
export function render(pathname: string): string {
  // The build knows its public route modules. Resolve them before rendering so
  // HTML contains completed content, never a streaming Suspense loading shell.
  const page = pathname === '/' ? <Home />
    : pathname === '/about' ? <About />
      : pathname === '/programs' ? <Programs />
        : pathname === '/get-involved' || pathname === '/contact' ? <GetInvolved />
          : pathname === '/blogs' ? <Blogs />
            : pathname.startsWith('/programs/') && publicPageMetadata[pathname] ? <ProgramDetail /> : null;
  if (!page) throw new Error(`Route is not available for static rendering: ${pathname}`);
  const html = renderToString(
    <StrictMode><StaticRouter location={pathname}><AppContent prerenderedPage={page} /></StaticRouter></StrictMode>,
  );
  if (html.includes('<!--$!-->') || html.includes('<!--$?-->')) throw new Error(`Prerender left incomplete content for ${pathname}`);
  return html;
}
