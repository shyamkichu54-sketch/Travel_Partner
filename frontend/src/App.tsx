import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import NewTrip from './pages/NewTrip';
import TripItinerary from './pages/TripItinerary';

function App() {
  // Automatically seed the guest token on app load if it doesn't exist
  if (!localStorage.getItem('token')) {
    localStorage.setItem('token', 'guest_token');
  }

  return (
    <Router>
      <div className="min-h-screen flex flex-col font-sans">
        <Navbar />
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Navigate to="/dashboard" replace />} />
            <Route path="/register" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/new-trip" element={<NewTrip />} />
            <Route path="/itinerary/:id" element={<TripItinerary />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

export default App;
