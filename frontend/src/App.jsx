import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import NavBar from './components/NavBar'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './context/AuthContext'
import BookParcelPage from './pages/BookParcelPage'
import LoginPage from './pages/LoginPage'
import MyParcelsPage from './pages/MyParcelsPage'
import './App.css'

const AgentPanel = lazy(() => import('./pages/AgentPanel'))

function App() {
  const { token, role } = useAuth()

  return (
    <div className="app-shell">
      {token && <NavBar />}
      <Routes>
        <Route
          path="/"
          element={
            token
              ? <Navigate to={role === 'agent' ? '/agent' : '/book'} replace />
              : <LoginPage />
          }
        />
        <Route
          path="/book"
          element={
            <ProtectedRoute>
              <BookParcelPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-parcels"
          element={
            <ProtectedRoute>
              <MyParcelsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/agent"
          element={
            <ProtectedRoute allowedRole="agent">
              <Suspense fallback={<main className="lazy-fallback">Loading agent tools…</main>}>
                <AgentPanel />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

export default App
