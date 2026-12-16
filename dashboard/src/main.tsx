import '@fontsource-variable/figtree'
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { toast, Toaster } from 'sonner'
import { Layout } from './components/Layout.tsx'
import './index.css'
import { ApiError } from './lib/api.ts'
import { SessionProvider } from './lib/session.tsx'
import { ForgotPasswordPage, LoginPage, ResetPasswordPage } from './pages/auth.tsx'
import { EntriesPage } from './pages/Entries.tsx'
import { OverviewPage } from './pages/Overview.tsx'
import { ReportsPage } from './pages/Reports.tsx'
import { ShiftsPage } from './pages/Shifts.tsx'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // 4xx answers will not change by asking again.
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.statusCode >= 400 && error.statusCode < 500),
    },
  },
  // Forms show their error next to the fields and opt out with meta.showsOwnError.
  mutationCache: new MutationCache({
    onError: (error, _variables, _result, mutation) => {
      if (!mutation.meta?.showsOwnError) toast.error(error.message)
    },
  }),
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route element={<Layout />}>
              <Route index element={<OverviewPage />} />
              <Route path="/entries" element={<EntriesPage />} />
              <Route path="/shifts" element={<ShiftsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster position="bottom-right" theme="system" richColors style={{ fontFamily: 'inherit' }} />
      </SessionProvider>
    </QueryClientProvider>
  </StrictMode>,
)
