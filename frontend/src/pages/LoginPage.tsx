import React, { useState } from 'react';
import { BarChart3, Lock, Mail, ShieldCheck } from 'lucide-react';

interface LoginPageProps {
  onLogin: (user: { name: string; email: string; role: string }) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('admin@churnguard.ai');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid company email address.');
      return;
    }
    setError(null);
    const localName = email.split('@')[0].replace(/[._-]/g, ' ');
    const displayName = localName.charAt(0).toUpperCase() + localName.slice(1);
    onLogin({
      name: email.toLowerCase() === 'admin@churnguard.ai' ? 'Company Authority' : displayName,
      email: email.trim(),
      role: 'Retention Admin',
    });
  };

  return (
    <div className="min-h-screen flex bg-[#eef2f9]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#0f1c3f] text-white flex-col justify-between p-12">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center shadow-lg">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight">ChurnGuard</span>
            <span className="text-xl font-semibold text-blue-400"> AI</span>
          </div>
        </div>

        <div className="space-y-4 max-w-md">
          <div className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full bg-white/10 text-blue-300 border border-white/10">
            <ShieldCheck className="w-4 h-4" />
            Authorized Company Portal
          </div>
          <h1 className="text-3xl font-bold leading-tight">
            Customer Churn Prediction &amp; Retention Intelligence
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Sign in with your company authority account to monitor churn KPIs, run real-time predictions,
            explore SHAP drivers, and manage retention strategies.
          </p>
        </div>

        <p className="text-xs text-slate-400">
          © {new Date().getFullYear()} ChurnGuard AI. Restricted to authorized personnel.
        </p>
      </div>

      {/* Right Login Form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl p-8 shadow-sm space-y-6">
          <div className="lg:hidden flex items-center gap-2.5 justify-center">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold text-[#0f1c3f]">
              ChurnGuard <span className="text-blue-600">AI</span>
            </span>
          </div>

          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-[#0f1c3f]">Authority Sign In</h2>
            <p className="text-sm text-slate-500">Enter your company credentials to access the dashboard.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-600">Company Email</label>
              <div className="relative mt-1">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  className="input-field !pl-10"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter company email"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-600">Password</label>
              <div className="relative mt-1">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  className="input-field !pl-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                />
              </div>
            </div>

            {error && <p className="text-xs text-rose-600">{error}</p>}

            <button type="submit" className="btn-primary w-full">
              Sign In to Dashboard →
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
