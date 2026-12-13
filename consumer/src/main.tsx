import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
// Only these, from the public entry: the bundle must not carry the rest.
import { Button, ThemeScope, type Theme } from '@meety-labs/ui';
import '@meety-labs/ui/styles.css';
import './app.css';

function App() {
  const [theme] = useState<Theme>('dark');
  const [count, setCount] = useState(0);
  return (
    <div className="p-4 font-serif">
      <p className="text-red-600" data-testid="host-text">
        The host's own text, with its own Tailwind.
      </p>
      <button className="rounded bg-blue-600 px-2 text-white" data-testid="host-button">
        Host
      </button>
      <ThemeScope theme={theme}>
        <Button variant="primary" onClick={() => setCount(count + 1)}>
          Pressed {count}
        </Button>
      </ThemeScope>
    </div>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
