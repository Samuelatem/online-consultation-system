import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// Polyfills for packages that expect Node globals in the browser (e.g., simple-peer -> randombytes)
if (typeof window !== 'undefined') {
  // global
  if (!window.global) window.global = window
  // process.env
  if (!window.process) window.process = { env: {} }
}

const queryClient = new QueryClient()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </QueryClientProvider>
  </StrictMode>,
)
