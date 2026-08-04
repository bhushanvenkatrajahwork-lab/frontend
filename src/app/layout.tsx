'use client';

import { ReactNode, useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { ToastProvider } from '../context/ToastContext';
import './globals.css';

export default function RootLayout({ children }: { children: ReactNode }) {
  const loadAuth = useAuthStore((state) => state.loadAuth);
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        retry: 1
      }
    }
  }));

  useEffect(() => {
    loadAuth();
  }, [loadAuth]);

  return (
    <html lang="en">
      <head>
        <title>Timetable AI - Centralized Scheduling Intelligence</title>
        <meta name="description" content="Centralized educational scheduling and fair substitution management platform" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            {children}
          </ToastProvider>
        </QueryClientProvider>
      </body>
    </html>
  );
}
