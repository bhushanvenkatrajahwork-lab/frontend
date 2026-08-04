'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export type ToastType = 'success' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
  };
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      removeToast(id);
    }, 4000);
  }, [removeToast]);

  const toast = {
    success: (message: string) => showToast(message, 'success'),
    error: (message: string) => showToast(message, 'error')
  };

  return (
    <ToastContext.Provider value={{ toast, showToast }}>
      {children}
      {/* Floating Pop-Up Container at Top Right */}
      <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm sm:max-w-md w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-xl border text-xs font-semibold text-white transition-all transform animate-in fade-in slide-in-from-top-4 duration-200 ${
              item.type === 'success'
                ? 'bg-emerald-600 border-emerald-500/40 shadow-emerald-900/20'
                : 'bg-rose-600 border-rose-500/40 shadow-rose-900/20'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {item.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-100" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-100" />
              )}
              <span className="leading-snug break-words">{item.message}</span>
            </div>
            <button
              onClick={() => removeToast(item.id)}
              className="text-white/80 hover:text-white p-0.5 rounded-lg hover:bg-white/10 transition-colors shrink-0"
              title="Close notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
