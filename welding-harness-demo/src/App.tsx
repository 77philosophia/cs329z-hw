import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import DiagnosisPage from './pages/DiagnosisPage'
import OverviewPage from './pages/OverviewPage'
import RecipesPage from './pages/RecipesPage'
import TaskDetailPage from './pages/TaskDetailPage'
import TasksPage from './pages/TasksPage'
import TraceabilityPage from './pages/TraceabilityPage'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/overview" replace />} />
        <Route path="/overview" element={<OverviewPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/tasks/:taskId" element={<TaskDetailPage />} />
        <Route path="/diagnosis" element={<DiagnosisPage />} />
        <Route path="/trace" element={<TraceabilityPage />} />
        <Route path="/recipes" element={<RecipesPage />} />
        <Route path="*" element={<Navigate to="/overview" replace />} />
      </Route>
    </Routes>
  )
}
