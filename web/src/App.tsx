import { BrowserRouter } from 'react-router';

import { AppRouter } from './core/router/app.router';

/** Mounts the declarative router against the browser's address and history. */
function App() {
  return (
    <BrowserRouter>
      <AppRouter />
    </BrowserRouter>
  );
}

export default App;
