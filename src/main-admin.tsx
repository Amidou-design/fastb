import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AdminRouter } from './pages/AdminRouter';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AdminRouter />
  </StrictMode>
);
