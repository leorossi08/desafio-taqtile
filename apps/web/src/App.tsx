import { LoginPage } from '@components/auth/login.page';
import { ProtectedRoute } from '@components/auth/protected-route.component';
import { RegisterPage } from '@components/auth/register.page';
import { ErrorBoundary } from '@components/common/error-boundary.component';
import QuestBoardPage from '@components/quests/quest-board.page';
import { AuthProvider } from '@core/auth/auth.context';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';

const App = () => {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <main>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <QuestBoardPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;
