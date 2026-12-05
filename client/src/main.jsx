import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import AppRoutes from './routes/AppRoutes';
import Intro from './components/Intro';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Intro />
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{ style: { background: '#0F1B2D', color: '#fff', borderRadius: '10px', fontSize: '14px' } }}
        />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
