import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/bagel-fat-one/latin-400.css';
import '@fontsource-variable/nunito';
import '@fontsource/noto-sans-gurmukhi/gurmukhi-500.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/machine2d.css';
import './styles/casino.css';
import './styles/intro.css';
import './styles/reveal.css';
import './styles/achievements.css';
import './styles/progress.css';

const App = lazy(() => import('./App'));
const SymbolSheet = lazy(() => import('./dev/SymbolSheet'));

const params = new URLSearchParams(location.search);
const Root = import.meta.env.DEV && params.has('sheet') ? SymbolSheet : App;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <Root />
    </Suspense>
  </StrictMode>,
);
