import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from './ProtectedRoute';
import LoginPage from '../pages/public/LoginPage';
import RegisterPage from '../pages/public/RegisterPage';
import DocumentLibraryPage from '../pages/user/DocumentLibraryPage';
import ComplianceChatPage from '../pages/user/ComplianceChatPage';
import RegulatoryComparisonPage from '../pages/user/RegulatoryComparisonPage';
import ComplianceGapAnalysisPage from '../pages/user/ComplianceGapAnalysisPage';
import { ROUTES } from './routePaths';
import DashboardPage from '../pages/user/DashboardPage';
import ActionTrackerPage from '../pages/user/ActionTrackerPage';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTES.LOGIN} element={<LoginPage />} />
      <Route path={ROUTES.REGISTER} element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path={ROUTES.DASHBOARD} element={<DashboardPage/>} />
          <Route path={ROUTES.CHAT} element={<ComplianceChatPage />} />
          <Route path={ROUTES.DOCUMENTS} element={<DocumentLibraryPage />} />
          <Route path={ROUTES.COMPARISON} element={<RegulatoryComparisonPage />} />
          <Route path={ROUTES.GAP_ANALYSIS} element={<ComplianceGapAnalysisPage />} />
          <Route path={ROUTES.ACTIONS} element={<ActionTrackerPage/>}/>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={ROUTES.LOGIN} replace />} />
    </Routes>
  );
}
