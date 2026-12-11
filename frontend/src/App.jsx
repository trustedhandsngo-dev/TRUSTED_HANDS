import { useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { Toaster } from 'sonner';
import { MotionConfig } from 'motion/react';
import { routes } from '@/routes/AppRoutes';
import { preloadPages } from '@/routes/page';
import { useAppBootstrap } from '@/app/useAppBootstrap';

export default function App() {
  useAppBootstrap();
  const signedIn = useSelector((s) => s.auth.status === 'authenticated');
  useEffect(() => preloadPages('public'), []);
  useEffect(() => { if (signedIn) preloadPages('admin'); }, [signedIn]);
  const router = useMemo(() =>  createBrowserRouter(routes), []);  
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors closeButton toastOptions={{ style: { borderRadius: '6px' } }} />
    </MotionConfig>
  );
}
