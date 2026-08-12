import { useState } from "react";
import { Send, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { API_BASE } from "../../utils/config";

const SubscriptionBox = () => {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setStatus("loading");
    try {
      const res = await fetch(`${API_BASE}/blogs/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      
      if (data.success) {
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
    }
  };

  return (
    <div className="bg-[#042F2E] rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden shadow-lg">
      <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500 rounded-full blur-[80px] opacity-40 -mr-10 -mt-10 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-teal-400 rounded-full blur-[60px] opacity-30 -ml-10 -mb-10 pointer-events-none" />

      <div className="relative z-10">
        <h3 className="text-xl font-bold mb-2">Weekly Dispatches</h3>
        <p className="text-teal-100 text-sm mb-6 leading-relaxed">
          Get the latest grassroots stories and impact research directly in your inbox.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status !== "idle") setStatus("idle");
              }}
              placeholder="Enter your email"
              className="w-full pl-4 pr-12 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder:text-teal-200/60 focus:outline-none focus:ring-2 focus:ring-orange-500 transition-all text-sm backdrop-blur-sm"
              required
            />
            <button
              type="submit"
              disabled={status === "loading" || status === "success" || !email}
              className="absolute right-1 top-1 bottom-1 px-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {status === "loading" ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} className={status === "success" ? "hidden" : ""} />
              )}
            </button>
          </div>

          {status === "success" && (
            <div className="flex items-center gap-1.5 text-green-400 text-xs font-medium animate-in fade-in slide-in-from-bottom-1">
              <CheckCircle size={14} />
              <span>{message}</span>
            </div>
          )}
          
          {status === "error" && (
            <div className="flex items-center gap-1.5 text-red-400 text-xs font-medium animate-in fade-in slide-in-from-bottom-1">
              <AlertCircle size={14} />
              <span>{message}</span>
            </div>
          )}
        </form>

        <p className="text-[10px] text-teal-200/50 mt-4 text-center">
          By subscribing, you agree to our Privacy Policy and consent to receive updates.
        </p>
      </div>
    </div>
  );
};

export default SubscriptionBox;
