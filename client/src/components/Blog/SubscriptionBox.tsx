import { apiFetch } from '../../utils/apiFetch';
import { useRef, useState } from "react";
import { Send, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { API_BASE } from "../../utils/config";

const SubscriptionBox = () => {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const inFlight = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || inFlight.current) return;

    inFlight.current = true;
    setStatus("loading");
    try {
      const res = await apiFetch(`${API_BASE}/blogs/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      
      if (res.ok && data.success) {
        setStatus("success");
        setMessage("Subscribed successfully!");
        setEmail("");
      } else {
        setStatus("error");
        setMessage(data.message || "Subscription failed");
      }
    } catch (error) {
      setStatus("error");
      setMessage("Failed to connect. Try again.");
    } finally {
      inFlight.current = false;
    }
  };

  return (
    <div className="bg-[#042F2E] rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden shadow-lg">
      <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500 rounded-full blur-[80px] opacity-40 -mr-10 -mt-10 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-teal-400 rounded-full blur-[60px] opacity-30 -ml-10 -mb-10 pointer-events-none" />

      <div className="relative z-10">
        <h2 className="text-xl font-bold mb-2">Weekly Dispatches</h2>
        <p className="text-teal-100 text-sm mb-6 leading-relaxed">
          Get the latest grassroots stories and impact research directly in your inbox.
        </p>

        <form onSubmit={handleSubmit} aria-busy={status === 'loading'} className="space-y-3">
          <div className="relative">
            <input
              type="email"
              name="email"
              autoComplete="email"
              aria-label="Email address for weekly dispatches"
              disabled={status === 'loading'}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status !== "idle") setStatus("idle");
              }}
              placeholder="Enter your email"
              className="w-full pl-4 pr-14 py-3.5 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-teal-100/80 focus:ring-2 focus:ring-orange-500 transition-all text-base sm:text-sm backdrop-blur-sm"
              required
            />
            <button
              type="submit"
              aria-label={status === 'loading' ? 'Subscribing to weekly dispatches' : 'Subscribe to weekly dispatches'}
              disabled={status === "loading" || status === "success" || !email}
              className="absolute right-1 top-1 h-11 w-11 bg-orange-400 hover:bg-orange-300 text-[#042F2E] rounded-lg transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {status === "loading" ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} className={status === "success" ? "hidden" : ""} />
              )}
            </button>
          </div>

          {status === "success" && (
            <div role="status" className="flex items-center gap-1.5 text-green-300 text-xs font-medium animate-in fade-in slide-in-from-bottom-1">
              <CheckCircle size={14} />
              <span>{message}</span>
            </div>
          )}
          
          {status === "error" && (
            <div role="alert" className="flex items-center gap-1.5 text-red-300 text-xs font-medium animate-in fade-in slide-in-from-bottom-1">
              <AlertCircle size={14} />
              <span>{message}</span>
            </div>
          )}
        </form>

        <p className="text-[10px] text-teal-100/80 mt-4 text-center">
          By subscribing, you agree to our Privacy Policy and consent to receive updates.
        </p>
      </div>
    </div>
  );
};

export default SubscriptionBox;
