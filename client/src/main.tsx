import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
// The library page is set in the same display font as the maps, and must not wait for the art to get it.
import '@wondermap/illustrations/fonts';
import './styles/theme.css';
import './styles/editor.css';
import './styles/home.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
