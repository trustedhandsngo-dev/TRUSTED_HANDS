import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { z } from 'zod';
import App from './App';
import { store } from '@/store';
import '@/styles/index.css';

// The site's h content security policy forbids generating code at run time, so validation must not try.
z.config({ jitless: true });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
