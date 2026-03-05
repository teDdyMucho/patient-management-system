import { useState } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Admissions } from './pages/Admissions';
import { Patients } from './pages/Patients';
import { Rooms } from './pages/Rooms';
import { Billing } from './pages/Billing';

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentPage} />;
      case 'admissions':
        return <Admissions />;
      case 'patients':
        return <Patients />;
      case 'rooms':
        return <Rooms />;
      case 'billing':
        return <Billing />;
      default:
        return <Dashboard onNavigate={setCurrentPage} />;
    }
  };

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
      {renderPage()}
    </Layout>
  );
}

export default App;
