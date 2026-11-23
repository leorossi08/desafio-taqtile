import { LoginPage } from '@components/auth/login.page';
import { ProtectedRoute } from '@components/auth/protected-route.component';
import { RegisterPage } from '@components/auth/register.page';
import CalendarPage from '@components/calendar/calendar.page';
import { ErrorBoundary } from '@components/common/error-boundary.component';
import { ToastViewport } from '@components/common/toast-viewport.component';
import { AppShell } from '@components/layout/app-shell.component';
import QuestBoardPage from '@components/quests/quest-board.page';
import { AuthProvider } from '@core/auth/auth.context';
import { RealtimeProvider } from '@core/realtime/realtime.context';
import { ToastProvider } from '@core/toast/toast.context';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';

const App = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <RealtimeProvider>
              <main>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route
                    element={
                      <ProtectedRoute>
                        <AppShell />
                      </ProtectedRoute>
                    }>
                    <Route path="/" element={<QuestBoardPage />} />
                    <Route path="/calendar" element={<CalendarPage />} />
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
              <ToastViewport />
            </RealtimeProvider>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
