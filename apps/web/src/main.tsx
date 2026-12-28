import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@hit-clash/design-tokens/tokens.css';
import './styles.css';
import { App } from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Elemento #root não encontrado.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
