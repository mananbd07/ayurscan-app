import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Info, X, type LucideIcon } from 'lucide-react';

export type ToastVariant = 'success' | 'warning' | 'info';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
  success: (message: string) => void;
  warning: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
  success: () => {},
  warning: () => {},
  info: () => {}
});

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    pillBg: string;
    iconBg: string;
    text: string;
    Icon: LucideIcon;
  }
> = {
  success: {
    pillBg: 'bg-white/92 border-[#17332A]/20 shadow-[0_12px_32px_rgba(23,51,42,0.14)]',
    iconBg: 'bg-[#EDF4F0] text-[#17332A]',
    text: 'text-[#17332A]',
    Icon: CheckCircle2
  },
  warning: {
    pillBg: 'bg-white/92 border-[#C85A28]/30 shadow-[0_12px_32px_rgba(200,90,40,0.16)]',
    iconBg: 'bg-[#FCF0EB] text-[#C85A28]',
    text: 'text-[#17332A]',
    Icon: AlertTriangle
  },
  info: {
    pillBg: 'bg-white/92 border-[#1F6E7A]/25 shadow-[0_12px_32px_rgba(31,110,122,0.14)]',
    iconBg: 'bg-[#EAF4F6] text-[#1F6E7A]',
    text: 'text-[#17332A]',
    Icon: Info
  }
};

const ToastPill: React.FC<{
  item: ToastItem;
  onDismiss: (id: string) => void;
}> = ({ item, onDismiss }) => {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(item.id), 3000);
    return () => clearTimeout(timer);
  }, [item.id, onDismiss]);

  const style = VARIANT_STYLES[item.variant];
  const Icon = style.Icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-auto backdrop-blur-xl border rounded-full pl-2 pr-3 py-1.5 flex items-center gap-2.5 max-w-sm animate-toast-enter ${style.pillBg}`}
    >
      <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${style.iconBg}`}>
        <Icon size={15} />
      </span>
      <span className={`text-xs font-semibold leading-snug ${style.text}`}>
        {item.message}
      </span>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
        className="p-1 text-[#5E7467] hover:text-[#17332A] rounded-full transition-colors shrink-0 active:scale-90"
      >
        <X size={13} />
      </button>
    </div>
  );
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
  }, []);

  const success = useCallback((message: string) => showToast(message, 'success'), [showToast]);
  const warning = useCallback((message: string) => showToast(message, 'warning'), [showToast]);
  const info = useCallback((message: string) => showToast(message, 'info'), [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, success, warning, info }}>
      {children}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 lg:left-auto lg:right-6 lg:translate-x-0 z-[100] pointer-events-none flex flex-col items-center lg:items-end gap-2 px-4 w-full max-w-md lg:w-auto">
        {toasts.map((item) => (
          <ToastPill key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};
