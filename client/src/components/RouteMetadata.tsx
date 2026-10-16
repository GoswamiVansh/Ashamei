import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { applyPageMetadata, pageMetadata } from '../utils/seo';

export default function RouteMetadata() {
  const { pathname } = useLocation();
  useEffect(() => {
    applyPageMetadata(pageMetadata(pathname), pathname, import.meta.env.VITE_SITE_URL);
  }, [pathname]);
  return null;
}
