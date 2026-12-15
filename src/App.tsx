import { Navigate, Route, Routes } from 'react-router-dom'
import { BizPilotDashboard, BizPilotLogin } from '../components/bizpilot-dashboard'
import ChatInboxPage from './ChatInboxPage.jsx'
import SettingsPage from './SettingsPage.jsx'
import ApprovalsPage from './ApprovalsPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<BizPilotDashboard />} />
      <Route path="/login" element={<BizPilotLogin />} />
      <Route path="/register" element={<BizPilotLogin initialMode="register" />} />
      <Route path="/chat" element={<ChatInboxPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/approvals" element={<ApprovalsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
