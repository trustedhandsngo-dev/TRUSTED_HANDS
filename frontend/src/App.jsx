import { useMemo } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { Toaster } from 'sonner';
import { MotionConfig } from 'motion/react';
import { routes } from '@/routes/AppRoutes';
import { useAppBootstrap } from '@/app/useAppBootstrap';

export default function App() {
  useAppBootstrap();
  const router = useMemo(() =>  createBrowserRouter(routes), []);  
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors closeButton toastOptions={{ style: { borderRadius: '6px' } }} />
    </MotionConfig>
  );
}
