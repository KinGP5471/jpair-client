import React, { createContext, useContext, useReducer, useCallback, useEffect, ReactNode } from 'react'
import { UserInfo, user as userApi, isLoggedIn, clearTokens } from '../services/api'

// ===== 状态类型 =====
interface AppState {
  user: UserInfo | null
  loading: boolean
  networkOnline: boolean
  wsConnected: boolean
}

type AppAction =
  | { type: 'SET_USER'; payload: UserInfo | null }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_NETWORK'; payload: boolean }
  | { type: 'SET_WS'; payload: boolean }
  | { type: 'UPDATE_BALANCE'; payload: number }

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_USER': return { ...state, user: action.payload }
    case 'SET_LOADING': return { ...state, loading: action.payload }
    case 'SET_NETWORK': return { ...state, networkOnline: action.payload }
    case 'SET_WS': return { ...state, wsConnected: action.payload }
    case 'UPDATE_BALANCE':
      return state.user
        ? { ...state, user: { ...state.user, balance: action.payload } }
        : state
    default: return state
  }
}

const initialState: AppState = {
  user: null,
  loading: true,
  networkOnline: navigator.onLine,
  wsConnected: false,
}

// ===== Context =====
interface AppContextValue {
  state: AppState
  dispatch: React.Dispatch<AppAction>
  refreshUser: () => Promise<void>
  logout: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  const refreshUser = useCallback(async () => {
    if (!isLoggedIn()) {
      dispatch({ type: 'SET_USER', payload: null })
      dispatch({ type: 'SET_LOADING', payload: false })
      return
    }
    try {
      const profile = await userApi.profile()
      dispatch({ type: 'SET_USER', payload: profile })
    } catch {
      dispatch({ type: 'SET_USER', payload: null })
    }
    dispatch({ type: 'SET_LOADING', payload: false })
  }, [])

  const logout = useCallback(() => {
    clearTokens()
    dispatch({ type: 'SET_USER', payload: null })
    window.location.hash = '#/login'
  }, [])

  // 初始化加载用户信息
  useEffect(() => { refreshUser() }, [refreshUser])

  // 网络状态监听
  useEffect(() => {
    const onOnline = () => dispatch({ type: 'SET_NETWORK', payload: true })
    const onOffline = () => dispatch({ type: 'SET_NETWORK', payload: false })
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  return (
    <AppContext.Provider value={{ state, dispatch, refreshUser, logout }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
