import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Brain,
  FileSpreadsheet,
  Info,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  Pencil,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

export interface AuthUser {
  name: string;
  email: string;
  role: string;
  department?: string;
}

interface DashboardLayoutProps {
  user: AuthUser;
  onUpdateUser: (user: AuthUser) => void;
  onLogout: () => void;
}

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/predict', label: 'Churn Prediction', icon: ShieldAlert },
  { to: '/bulk', label: 'Bulk Prediction', icon: FileSpreadsheet },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/segmentation', label: 'Segmentation', icon: Users },
  { to: '/explainability', label: 'Explainable AI', icon: Brain },
  { to: '/recommendations', label: 'Recommendations', icon: Lightbulb },
  { to: '/models', label: 'Model Performance', icon: Activity },
  { to: '/customers', label: 'Customer Management', icon: Users },
  { to: '/about', label: 'About', icon: Info },
];

export default function DashboardLayout({ user, onUpdateUser, onLogout }: DashboardLayoutProps) {
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [draft, setDraft] = useState<AuthUser>({
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department || 'Retention & Analytics',
  });

  const openProfile = () => {
    setDraft({
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department || 'Retention & Analytics',
    });
    setProfileOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim() || !draft.email.trim()) return;
    onUpdateUser({
      name: draft.name.trim(),
      email: draft.email.trim(),
      role: draft.role.trim() || 'Retention Admin',
      department: draft.department?.trim() || 'Retention & Analytics',
    });
    setProfileOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#eef2f9] text-slate-800">
      {/* Deep Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0f1c3f] text-slate-200 flex flex-col transform transition-transform lg:static lg:translate-x-0 shadow-xl ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-20 flex items-center justify-between px-5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center shadow-md">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold text-white tracking-tight">ChurnGuard</span>
              <span className="text-lg font-semibold text-blue-400"> AI</span>
            </div>
          </div>
          <button className="lg:hidden text-slate-300" onClick={() => setOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#2f6fed] text-white shadow-md shadow-blue-600/30'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 m-3 rounded-2xl bg-white/5 border border-white/10">
          <div className="flex items-center gap-2 text-blue-300 text-xs font-semibold">
            <Sparkles className="w-4 h-4" />
            Smart Insights
          </div>
          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
            AI-powered retention intelligence for proactive customer care.
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200/80 flex items-center justify-between px-6 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button className="lg:hidden text-slate-600" onClick={() => setOpen(true)}>
              <Menu className="w-6 h-6" />
            </button>
            <p className="text-sm font-semibold text-[#0f1c3f] hidden sm:block">
              ChurnGuard AI — Retention Intelligence
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={openProfile}
              className="flex items-center gap-2.5 rounded-xl px-2 py-1 hover:bg-slate-50 transition text-left"
              title="Edit account details"
            >
              <div className="hidden sm:block text-right leading-tight">
                <p className="text-xs font-semibold text-[#0f1c3f] flex items-center justify-end gap-1">
                  {user.name}
                  <Pencil className="w-3 h-3 text-slate-400" />
                </p>
                <p className="text-[11px] text-slate-500">{user.role}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-sm font-bold flex items-center justify-center shadow-sm">
                {user.name.charAt(0).toUpperCase()}
              </div>
            </button>
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-rose-600 transition"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>

      {/* Edit Account Details Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#0f1c3f]">Account Details</h2>
                <p className="text-xs text-slate-500">Edit your company authority profile.</p>
              </div>
              <button
                onClick={() => setProfileOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-600">Full Name</label>
                <input
                  className="input-field mt-1"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Company Email</label>
                <input
                  type="email"
                  className="input-field mt-1"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Role / Title</label>
                <input
                  className="input-field mt-1"
                  value={draft.role}
                  onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Department</label>
                <input
                  className="input-field mt-1"
                  value={draft.department || ''}
                  onChange={(e) => setDraft({ ...draft, department: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
