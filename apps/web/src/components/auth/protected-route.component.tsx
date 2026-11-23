import { ActivityIndicator } from '@atomic/atm.activity-indicator';
import { useAuth } from '@core/auth/auth.context';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { style } from './protected-route.component.style';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { player, isLoading } = useAuth();
  const classes = style();

  if (isLoading) {
    return (
      <div className={classes.container()}>
        <output className={classes.statusBox()}>
          <ActivityIndicator type="spinner" />
          <span>Verificando sua ficha na guilda...</span>
        </output>
      </div>
    );
  }

  if (!player) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
