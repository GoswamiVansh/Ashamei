import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, lazy, Suspense, type ReactNode } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AppErrorBoundary from './components/AppErrorBoundary';
import RouteMetadata from './components/RouteMetadata';
import { Toaster } from 'react-hot-toast';
const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Programs = lazy(() => import('./pages/Programs'));
const ProgramDetail = lazy(() => import('./pages/ProgramDetail'));
const GetInvolved = lazy(() => import('./pages/GetInvolved'));
const Blogs = lazy(() => import('./pages/Blogs'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const Donate = lazy(() => import('./pages/Donate'));
const MyDonations = lazy(() => import('./pages/MyDonations'));

const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (pathname === '/reset-password') { window.scrollTo(0, 0); return; }
    if (!hash) { window.scrollTo(0, 0); return; }
    const scroll = () => {
      const target = document.getElementById(hash.slice(1));
      if (!target) return false;
      target.scrollIntoView({ block: 'start' });
      return true;
    };
    if (scroll()) return;
    const observer = new MutationObserver(() => { if (scroll()) observer.disconnect(); });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [pathname, hash]);
  return null;
};

const AddBlog = lazy(() => import('./pages/AddBlog'));
const MyBlogs = lazy(() => import('./pages/MyBlogs'));
const Profile = lazy(() => import('./pages/Profile'));
const BlogDetail = lazy(() => import('./pages/BlogDetail'));

const Unsubscribe = lazy(() => import('./pages/Unsubscribe'));
const Login = lazy(() => import('./pages/Login'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const NotFound = lazy(() => import('./pages/NotFound'));

import { ContextProvider } from './context/userContext';

const AppRoutes = ({ prerenderedPage }: { prerenderedPage?: ReactNode }) => {
  const { pathname } = useLocation();
  return (
      <Routes key={pathname}>
        <Route path="/" element={prerenderedPage ?? <Home />} />
        <Route path="/about" element={prerenderedPage ?? <About />} />
        <Route path="/programs" element={prerenderedPage ?? <Programs />} />
        <Route path="/programs/:slug" element={prerenderedPage ?? <ProgramDetail />} />
        <Route path="/get-involved" element={prerenderedPage ?? <GetInvolved />} />
        {/* Contact merged into Get Involved — this route opens its enquiry tab */}
        <Route path="/contact" element={prerenderedPage ?? <GetInvolved />} />
        <Route path="/blogs" element={prerenderedPage ?? <Blogs />} />
        <Route path="/blogs/:slug" element={<BlogDetail />} />
        <Route path="/addBlog" element={<AddBlog />} />
        <Route path="/myblogs" element={<MyBlogs />} />
        <Route path="/donate" element={prerenderedPage ?? <Donate />} />
        <Route path="/my-donations" element={<MyDonations />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/unsubscribe" element={<Unsubscribe />} />
        <Route path="/admin" element={<AdminDashboard />} />

        <Route path="/login" element={<Login defaultIsLogin={true} />} />
        <Route path="/signup" element={<Login defaultIsLogin={false} />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Catch-all — without this an unknown URL renders a header and footer
            wrapped around nothing at all. */}
        <Route path="*" element={<NotFound />} />
      </Routes>
  );
};


const AppLayout = ({ prerenderedPage }: { prerenderedPage?: ReactNode }) => {
  const location = useLocation();
  const isAuthPage = ['/login', '/signup', '/forgot-password', '/reset-password'].includes(location.pathname);

  return (
    <>
      <ScrollToTop />
      <RouteMetadata />
      <Toaster position="top-center" />
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-5 focus:py-3 focus:font-bold focus:text-[#042F2E] focus:shadow-lg">
        Skip to main content
      </a>
      {!isAuthPage && <Navbar />}
      <div id="main-content" tabIndex={-1}>
        <AppErrorBoundary><Suspense fallback={<main className="min-h-screen grid place-items-center" role="status">Loading…</main>}><AppRoutes prerenderedPage={prerenderedPage} /></Suspense></AppErrorBoundary>
      </div>
      {!isAuthPage && <Footer />}
    </>
  );
};

export const AppContent = ({ prerenderedPage }: { prerenderedPage?: ReactNode }) => <ContextProvider><AppLayout prerenderedPage={prerenderedPage} /></ContextProvider>;

function App() {
  return <Router><AppContent /></Router>;
}

export default App;
