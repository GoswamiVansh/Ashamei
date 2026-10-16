import { apiFetch } from '../utils/apiFetch';
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Mail, Lock, AlertCircle, Loader2, Eye, EyeOff, User } from "lucide-react";
import { useUser } from "../context/userContext";
import { API_BASE } from "../utils/config";
import ResponsiveImage from '../components/ResponsiveImage';

const Login = ({ defaultIsLogin = true }: { defaultIsLogin?: boolean }) => {
  const [isLogin, setIsLogin] = useState(defaultIsLogin);
  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const inFlight = useRef(false);
  const { user, setUser } = useUser();
  const navigate = useNavigate();

  // Someone already signed in has no business on the sign-in screen; send
  // admins to their dashboard and everyone else home.
  useEffect(() => {
    if (user) {
      navigate(user.role === "admin" ? "/admin" : "/", { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setIsLoading(true);
    setError("");

    try {
      const endpoint = isLogin ? "/auth/login" : "/auth/signup";
      const body = isLogin ? { email, password } : { fullname, email, password };

      const response = await apiFetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });

      if (response.status >= 500) {
        setError("Service temporarily unavailable. Please try again shortly.");
        return;
      }

      const data = await response.json();

      if (response.ok && data.success) {
        setUser(data.user);
        navigate(data.user?.role === "admin" ? "/admin" : "/", { replace: true });
      } else {
        setError(data.message || `An error occurred during ${isLogin ? 'login' : 'signup'}.`);
      }
    } catch (err: any) {
      setError(`An error occurred during ${isLogin ? 'login' : 'signup'}.`);
    } finally {
      inFlight.current = false;
      setIsLoading(false);
    }
  };

  return (
    <main
      className="min-h-screen bg-[#042F2E] flex items-center relative overflow-hidden"
    >
      <ResponsiveImage src="/loginBG.png" mobileSrc="/loginBG-mobile.png" mobileMedia="(max-width: 639px) and (max-aspect-ratio: 768/941)" mobileSizes="82vh" alt="" loading="eager" fetchPriority="high" sizes="(max-width: 1023px) 1672px, (max-aspect-ratio: 1672/941) 178vh, 100vw" className="absolute inset-0 h-full w-full object-cover object-center" />
      {/* Overlay with black shade on the left */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent z-0 pointer-events-none"></div>

      {/* Absolute Logo at top left */}
      <div className="absolute top-8 left-6 sm:left-12 lg:left-20 z-20">
        <Link to="/">
          <ResponsiveImage src="/ashamei.png" alt="Ashamei Foundation" loading="eager" sizes="(min-width: 640px) 210px, 150px" className="h-10 w-auto sm:h-14 object-contain" />
        </Link>
      </div>

      <div className="relative z-10 flex flex-col lg:flex-row w-full max-w-[1400px] mx-auto px-6 sm:px-12 lg:px-20 py-12 items-center justify-between gap-12 lg:gap-24">
        
        {/* Left Side: Content */}
        <div className="flex-1 w-full flex flex-col justify-center pt-16 lg:pt-0">
          {/* Headline */}
          <p className="text-4xl sm:text-5xl lg:text-6xl font-sans text-white font-black tracking-tight leading-tight mb-6 drop-shadow-md">
            Building stronger<br />communities.<br />
            Creating a <span className="text-[#e27330]">better tomorrow.</span>
          </p>

          {/* Divider */}
          <div className="w-12 h-0.5 bg-[#e27330] mb-6"></div>

          {/* Paragraph */}
          <p className="text-lg sm:text-xl text-white/90 max-w-lg font-medium leading-relaxed drop-shadow-md">
            Ashamei Foundation works at the grassroots to empower lives and bring positive change through health, education, livelihood and sustainability.
          </p>
        </div>

        {/* Right Side: Login Card */}
        <div className="w-full max-w-md lg:max-w-[440px] flex-shrink-0">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full p-6 sm:p-10 border border-slate-100/50 backdrop-blur-sm">
            
            <div className="text-center mb-8">
              <h1 id="auth-heading" className="text-2xl font-bold text-[#042F2E]">
                {isLogin ? "Welcome Back" : "Create an account"}
              </h1>
              <p className="text-sm text-slate-500 mt-2 font-medium">
                {isLogin ? "Sign in to your account to continue" : "Join our community to submit and interact with stories."}
              </p>
            </div>

            {/* Form */}
            <form className="space-y-5" onSubmit={handleSubmit} aria-labelledby="auth-heading" aria-busy={isLoading}>
              {error && (
                <div role="alert" id="auth-error" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-start gap-3 text-sm">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <p>{error}</p>
                </div>
              )}

              {!isLogin && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Full Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="text"
                      name="name"
                      disabled={isLoading}
                      required={!isLogin}
                      value={fullname}
                      onChange={(e) => setFullname(e.target.value)}
                      className="block w-full pl-11 pr-3 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#042F2E] focus:border-[#042F2E] bg-white transition-colors text-base sm:text-sm font-medium outline-none shadow-sm"
                      id="auth-name" autoComplete="name" maxLength={120} placeholder="Enter your full name"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Email Address
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    disabled={isLoading}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-11 pr-3 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#042F2E] focus:border-[#042F2E] bg-white transition-colors text-base sm:text-sm font-medium outline-none shadow-sm"
                    id="auth-email" autoComplete="email" maxLength={254} placeholder="Enter your email"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-bold text-slate-700 mb-1.5 ml-1">Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    disabled={isLoading}
                    aria-describedby={!isLogin ? 'signup-password-guidance' : undefined}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-11 pr-10 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#042F2E] focus:border-[#042F2E] bg-white transition-colors text-base sm:text-sm font-medium outline-none shadow-sm"
                    id="auth-password" autoComplete={isLogin ? "current-password" : "new-password"} minLength={isLogin ? undefined : 8} placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    aria-controls="auth-password"
                    disabled={isLoading}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 min-w-11 min-h-11 px-3 flex items-center justify-center rounded-r-xl text-slate-600 hover:text-[#042F2E] focus-visible:ring-2 focus-visible:ring-[#042F2E] focus-visible:ring-offset-2"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
                {!isLogin && <p id="signup-password-guidance" className="mt-2 text-xs leading-relaxed text-slate-600">Use at least 8 characters and a password unique to this account.</p>}
              </div>

              {isLogin && (
                <div className="flex justify-end">
                  <Link to="/forgot-password" className="inline-flex min-h-11 items-center text-xs font-semibold text-[#042F2E] transition-colors hover:text-orange-700 underline-offset-4 hover:underline">Forgot password?</Link>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-bold text-white bg-[#042F2E] hover:bg-teal-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#042F2E] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <><Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /><span>{isLogin ? 'Signing in…' : 'Creating account…'}</span></>
                  ) : (
                    isLogin ? "Sign In" : "Sign Up"
                  )}
                </button>
              </div>
            </form>

            <div className="text-center">
              <p className="text-xs text-slate-500 font-medium">
                {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setError("");
                  }}
                  className="min-h-11 text-[#042F2E] hover:text-teal-700 font-bold transition-colors disabled:opacity-60"
                >
                  {isLogin ? "Sign up" : "Sign in"}
                </button>
              </p>
            </div>
          </div>
        </div>

      </div>
    </main>
  );
};

export default Login;

