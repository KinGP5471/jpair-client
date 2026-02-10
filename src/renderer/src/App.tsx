import React from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider, useApp } from './stores/AppContext'
import { isLoggedIn } from './services/api'
import SplashPage from './pages/SplashPage'
import LoginPage from './pages/LoginPage'
import MainPage from './pages/MainPage'
import RechargePage from './pages/RechargePage'
import TicketsPage from './pages/TicketsPage'
import './styles/global.css'

/** 需要登录才能访问的路由 */
function PrivateRoute({ children }: { children: React.ReactElement }) {
  return isLoggedIn() ? children : <Navigate to="/login" replace />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<SplashPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/main" element={<PrivateRoute><MainPage /></PrivateRoute>} />
      <Route path="/recharge" element={<PrivateRoute><RechargePage /></PrivateRoute>} />
      <Route path="/tickets" element={<PrivateRoute><TicketsPage /></PrivateRoute>} />
    </Routes>
  )
}

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </AppProvider>
  )
}
