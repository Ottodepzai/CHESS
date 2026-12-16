import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PopupView } from './components/PopupView';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PopupView />
  </StrictMode>
);
