import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AppLayout } from './layouts/AppLayout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AgentDetailPage } from './pages/agents/AgentDetailPage'
import { AgentLogsPage } from './pages/agents/AgentLogsPage'
import { AgentPlaygroundPage } from './pages/agents/AgentPlaygroundPage'
import { NewAgentPage } from './pages/agents/NewAgentPage'
import { SocialMediaStudioPage } from './pages/agents/SocialMediaStudioPage'
import { DashboardPage } from './pages/DashboardPage'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { SettingsPage } from './pages/SettingsPage'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/agents/new" element={<NewAgentPage />} />
              <Route path="/agents/:id" element={<AgentDetailPage />} />
              <Route path="/agents/:id/config" element={<AgentDetailPage />} />
              <Route path="/agents/:id/playground" element={<AgentPlaygroundPage />} />
              <Route path="/agents/:id/studio" element={<SocialMediaStudioPage />} />
              <Route path="/agents/:id/logs" element={<AgentLogsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
