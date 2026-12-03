import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { pwaService } from './services/pwa/PwaService';
import { authService } from './services/cloud/AuthService';

void pwaService.init();
void authService.restoreSession();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
