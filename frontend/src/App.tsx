import React from 'react';
import Dashboard from './pages/Dashboard';

const App: React.FC = () => {
  return (
    <>
      <Dashboard />
      <footer className="border-t border-gray-200 py-4 text-center text-sm text-gray-500">
        © 2026 Shreenath Pangal. All rights reserved.
      </footer>
    </>
  );
};

export default App;