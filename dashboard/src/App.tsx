import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import EmergencyDashboard from './pages/EmergencyDashboard';
import './index.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={
          <div className="loading-container" style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ fontSize: '1.8rem', marginBottom: '0.5rem' }}>🛡️ GuardianVoice Emergency Dashboard</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              Please use the secure link provided in your SMS alert, or test with the demo dashboard below.
            </p>
            <a 
              href="/emergency/demo-session-123" 
              style={{
                display: 'inline-block',
                padding: '0.8rem 1.5rem',
                backgroundColor: '#E53E3E',
                color: '#FFFFFF',
                borderRadius: '8px',
                fontWeight: 'bold',
                textDecoration: 'none'
              }}
            >
              🚀 Launch Demo Emergency Dashboard
            </a>
          </div>
        } />
        <Route path="/emergency/:id" element={<EmergencyDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
