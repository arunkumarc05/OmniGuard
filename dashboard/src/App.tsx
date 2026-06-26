import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import EmergencyDashboard from './pages/EmergencyDashboard';
import './index.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={
          <div className="loading-container">
            <h2>GuardianVoice Dashboard</h2>
            <p className="info-label">Please use the secure link provided in your SMS alert.</p>
          </div>
        } />
        <Route path="/emergency/:id" element={<EmergencyDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
