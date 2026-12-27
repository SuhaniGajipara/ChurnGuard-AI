import React, { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import DashboardPage from './pages/DashboardPage';
import PredictPage from './pages/PredictPage';
import BulkPredictPage from './pages/BulkPredictPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SegmentationPage from './pages/SegmentationPage';
import ExplainabilityPage from './pages/ExplainabilityPage';
import RecommendationsPage from './pages/RecommendationsPage';
import ModelPerformancePage from './pages/ModelPerformancePage';
import CustomersPage from './pages/CustomersPage';
import AboutPage from './pages/AboutPage';
import LoginPage from './pages/LoginPage';

interface AuthUser {
  name: string;
  email: string;
  role: string;
}

const STORAGE_KEY = 'churnguard_auth_user';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const handleLogin = (authUser: AuthUser) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(authUser));
    setUser(authUser);
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  };

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <Routes>
      <Route element={<DashboardLayout user={user} onUpdateUser={handleLogin} onLogout={handleLogout} />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/predict" element={<PredictPage />} />
        <Route path="/bulk" element={<BulkPredictPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/segmentation" element={<SegmentationPage />} />
        <Route path="/explainability" element={<ExplainabilityPage />} />
        <Route path="/recommendations" element={<RecommendationsPage />} />
        <Route path="/models" element={<ModelPerformancePage />} />
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/about" element={<AboutPage />} />
      </Route>
    </Routes>
  );
}
