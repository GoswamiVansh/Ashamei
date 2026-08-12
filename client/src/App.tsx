import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Programs from './pages/Programs';
import ProgramDetail from './pages/ProgramDetail';
import GetInvolved from './pages/GetInvolved';
import Donate from './pages/Donate';
import Media from './pages/Media';
import Awards from './pages/Awards';
import Financials from './pages/Financials';
import AnnualReports from './pages/AnnualReports';
import Policies from './pages/Policies';
import Blogs from './pages/Blogs';
import AdminDashboard from './pages/AdminDashboard';

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const PageTransition = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    transition={{ duration: 0.3, ease: 'easeInOut' }}
  >
    {children}
  </motion.div>
);

import AddBlog from './pages/AddBlog';
import MyBlogs from './pages/MyBlogs';
import Profile from './pages/Profile';
import BlogDetail from './pages/BlogDetail';

import Login from './pages/Login';
import Signup from './pages/Signup';
import { ContextProvider } from './context/userContext';

const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageTransition><Home /></PageTransition>} />
        <Route path="/about" element={<PageTransition><About /></PageTransition>} />
        <Route path="/programs" element={<PageTransition><Programs /></PageTransition>} />
        <Route path="/programs/:slug" element={<PageTransition><ProgramDetail /></PageTransition>} />
        <Route path="/get-involved" element={<PageTransition><GetInvolved /></PageTransition>} />
        {/* Contact merged into Get Involved — this route opens its enquiry tab */}
        <Route path="/contact" element={<PageTransition><GetInvolved /></PageTransition>} />
        <Route path="/donate" element={<PageTransition><Donate /></PageTransition>} />
        <Route path="/media" element={<PageTransition><Media /></PageTransition>} />
        <Route path="/awards" element={<PageTransition><Awards /></PageTransition>} />
        <Route path="/financials" element={<PageTransition><Financials /></PageTransition>} />
        <Route path="/annual-reports" element={<PageTransition><AnnualReports /></PageTransition>} />
        <Route path="/policies" element={<PageTransition><Policies /></PageTransition>} />
        <Route path="/blogs" element={<PageTransition><Blogs /></PageTransition>} />
        <Route path="/blogs/:slug" element={<PageTransition><BlogDetail /></PageTransition>} />
        <Route path="/addBlog" element={<PageTransition><AddBlog /></PageTransition>} />
        <Route path="/myblogs" element={<PageTransition><MyBlogs /></PageTransition>} />
        <Route path="/profile" element={<PageTransition><Profile /></PageTransition>} />
        <Route path="/admin" element={<PageTransition><AdminDashboard /></PageTransition>} />
        <Route path="/login" element={<PageTransition><Login defaultIsLogin={true} /></PageTransition>} />
        <Route path="/signup" element={<PageTransition><Login defaultIsLogin={false} /></PageTransition>} />
      </Routes>
    </AnimatePresence>
  );
};


const AppLayout = () => {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/signup';

  return (
    <>
      <ScrollToTop />
      {!isAuthPage && <Navbar />}
      <AnimatedRoutes />
      {!isAuthPage && <Footer />}
    </>
  );
};

function App() {
  return (
    <ContextProvider>
      <Router>
        <AppLayout />
      </Router>
    </ContextProvider>
  );
}

export default App;
