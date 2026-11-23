import { useI18n } from '@core/i18n/i18n.context';
import { useToast } from '@core/toast/toast.context';

export const ToastViewport = () => {
  const { t } = useI18n();
  const { toasts, dismissToast } = useToast();

  return (
    <div className="qb-toast-viewport" aria-live="polite" aria-atomic="false">
      {toasts.map(toast => (
        <output key={toast.id} className="qb-toast">
          <span className="qb-toast__message">{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              className="qb-toast__action"
              onClick={() => {
                toast.onAction?.();
                dismissToast(toast.id);
              }}>
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            className="qb-toast__close"
            aria-label={t.common.dismissNotification}
            onClick={() => dismissToast(toast.id)}>
            ×
          </button>
        </output>
      ))}
    </div>
  );
};
