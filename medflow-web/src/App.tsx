import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Shell        from './components/layout/Shell';
import DashboardPage from './pages/DashboardPage';
import TriagePage   from './pages/TriagePage';
import TeamPage     from './pages/TeamPage';
import ResourcePage from './pages/ResourcePage';
import RiskPage     from './pages/RiskPage';
import CommPage     from './pages/CommPage';
import OpsPage      from './pages/OpsPage';
import PatientsPage from './pages/PatientsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Shell>
        <Routes>
          <Route path="/"          element={<DashboardPage />} />
          <Route path="/triage"    element={<TriagePage />} />
          <Route path="/team"      element={<TeamPage />} />
          <Route path="/resources" element={<ResourcePage />} />
          <Route path="/risk"      element={<RiskPage />} />
          <Route path="/comm"      element={<CommPage />} />
          <Route path="/ops"       element={<OpsPage />} />
          <Route path="/patients"  element={<PatientsPage />} />
          <Route path="*"          element={<Navigate to="/" replace />} />
        </Routes>
      </Shell>
    </BrowserRouter>
  );
}
