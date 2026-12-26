import { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from './ProtectedRoute';
import LoginPage from '../pages/public/LoginPage';
import RegisterPage from '../pages/public/RegisterPage';
import DocumentLibraryPage from '../pages/user/DocumentLibraryPage';
import ComplianceChatPage from '../pages/user/ComplianceChatPage';
import RegulatoryComparisonPage from '../pages/user/RegulatoryComparisonPage';
import ComplianceGapAnalysisPage from '../pages/user/ComplianceGapAnalysisPage';
import DashboardPage from '../pages/user/DashboardPage';
import ActionTrackerPage from '../pages/user/ActionTrackerPage';
import { ROUTES } from './routePaths';

const APP_NAME = 'RegulaMind AI';

const PAGE_META = {
  [ROUTES.LOGIN]: {
    title: `Sign In | ${APP_NAME}`,
    description: 'Sign in to RegulaMind AI regulatory intelligence and compliance workspace.',
  },
  [ROUTES.REGISTER]: {
    title: `Create Account | ${APP_NAME}`,
    description: 'Create a RegulaMind AI account for regulatory analysis and compliance review.',
  },
  [ROUTES.DASHBOARD]: {
    title: `Dashboard | ${APP_NAME}`,
    description: 'Executive compliance metrics, indexed document stats, and gap status overview.',
  },
  [ROUTES.CHAT]: {
    title: `AI Compliance Chat | ${APP_NAME}`,
    description: 'Ask source-cited regulatory questions powered by Qdrant RAG and Gemini.',
  },
  [ROUTES.DOCUMENTS]: {
    title: `Document Library | ${APP_NAME}`,
    description: 'Upload, validate, and index PDF and DOCX regulatory documents and policies.',
  },
  [ROUTES.COMPARISON]: {
    title: `Regulatory Comparison | ${APP_NAME}`,
    description: 'Compare regulatory document versions with line-level diffs and AI summaries.',
  },
  [ROUTES.GAP_ANALYSIS]: {
    title: `Gap Analysis | ${APP_NAME}`,
    description: 'Identify and review potential gaps between external regulations and internal policies.',
  },
  [ROUTES.ACTIONS]: {
    title: `Action Tracker | ${APP_NAME}`,
    description: 'Track compliance remediation tasks, due dates, and resolution status.',
  },
};

function PageMetaUpdater() {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = PAGE_META[pathname] || {
      title: `${APP_NAME} — Regulatory Compliance Intelligence`,
      description: 'AI-powered regulatory intelligence and compliance gap analysis.',
    };
    document.title = meta.title;

    let descTag = document.querySelector('meta[name="description"]');
    if (!descTag) {
      descTag = document.createElement('meta');
      descTag.setAttribute('name', 'description');
      document.head.appendChild(descTag);
    }
    descTag.setAttribute('content', meta.description);
  }, [pathname]);

  return null;
}

export default function AppRoutes() {
  return (
    <>
      <PageMetaUpdater />
      <Routes>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.REGISTER} element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
            <Route path={ROUTES.CHAT} element={<ComplianceChatPage />} />
            <Route path={ROUTES.DOCUMENTS} element={<DocumentLibraryPage />} />
            <Route path={ROUTES.COMPARISON} element={<RegulatoryComparisonPage />} />
            <Route path={ROUTES.GAP_ANALYSIS} element={<ComplianceGapAnalysisPage />} />
            <Route path={ROUTES.ACTIONS} element={<ActionTrackerPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to={ROUTES.LOGIN} replace />} />
      </Routes>
    </>
  );
}
