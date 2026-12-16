import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { OptionsPageApp } from './components/OptionsPageApp';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <OptionsPageApp />
  </StrictMode>
);
