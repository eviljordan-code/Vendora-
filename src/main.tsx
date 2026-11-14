import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    (window as unknown as { __vendoraDeferredInstallPrompt?: Event }).__vendoraDeferredInstallPrompt = e;
  });

  registerSW({
    immediate: true,
    onRegisterError(error) {
      console.warn('Service worker registration notice:', error);
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
