import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Calendar, Compass, Sparkles, Globe, ArrowRight } from 'lucide-react';
import axios from 'axios';
import { getWikipediaImage, getStaticImageUrl } from '../utils/imageService';

const API_BASE = 'http://localhost:8000/api/v1';

interface Trip {
  id: number;
  destination: string;
  country: string;
  start_date: string;
  end_date: string;
  budget?: string;
  travel_style?: string;
}


const formatDate = (dateStr: string) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const getDuration = (start: string, end: string) => {
  if (!start || !end) return '';
  const diff = Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return `${diff} day${diff > 1 ? 's' : ''}`;
};

// ─── Trip Card with Wikipedia photo ───
const TripCard = ({ trip }: { trip: Trip }) => {
  const [imgSrc, setImgSrc] = useState('');
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    const query = trip.country ? `${trip.destination}, ${trip.country}` : trip.destination;
    const keywords = [trip.destination, trip.country || '', 'landmark', 'travel'].filter(Boolean);
    const sig = trip.destination.charCodeAt(0) + (trip.destination.charCodeAt(1) || 0) + trip.id;
    getWikipediaImage(query).then((wikiUrl) => {
      setImgSrc(wikiUrl || getStaticImageUrl(keywords, 800, 400, sig));
    });
  }, [trip.id, trip.destination, trip.country]);

  return (
    <Link to={`/itinerary/${trip.id}`}>
      <motion.div
        whileHover={{ y: -6, scale: 1.01 }}
        transition={{ duration: 0.25 }}
        className="bg-white rounded-3xl overflow-hidden shadow-sm border border-zinc-100 hover:shadow-xl transition-shadow h-full group cursor-pointer"
      >
        {/* Destination Photo from Unsplash */}
        <div className="relative h-44 overflow-hidden bg-gradient-to-br from-blue-100 to-purple-100">
          {!imgLoaded && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          <img
            src={imgSrc}
            alt={trip.destination}
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgLoaded(true)}
            className={`w-full h-full object-cover transition-all duration-700 group-hover:scale-110 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
          />
          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />

          {/* Destination Name on Image */}
          <div className="absolute bottom-3 left-4 right-4 flex justify-between items-end">
            <div>
              <h3 className="text-lg font-bold text-white leading-tight">{trip.destination}</h3>
              {trip.country && (
                <div className="flex items-center gap-1 mt-0.5">
                  <Globe className="w-3 h-3 text-white/70" />
                  <span className="text-xs text-white/70">{trip.country}</span>
                </div>
              )}
            </div>
            <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <div className="bg-accent text-white rounded-full p-1.5">
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Photo credit badge */}
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="text-[9px] text-white bg-black/40 px-1.5 py-0.5 rounded-full backdrop-blur-sm">📷 Flickr</span>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-5">
          <div className="flex items-center gap-2 text-sm text-zinc-500 mb-2">
            <Calendar className="w-3.5 h-3.5 text-accent" />
            <span>{formatDate(trip.start_date)} — {formatDate(trip.end_date)}</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs bg-accent/10 text-accent font-semibold px-2.5 py-1 rounded-full">
              {getDuration(trip.start_date, trip.end_date)}
            </span>
            {trip.budget && (
              <span className="text-xs bg-zinc-100 text-zinc-600 font-medium px-2.5 py-1 rounded-full">
                {trip.budget}
              </span>
            )}
            {trip.travel_style && (
              <span className="text-xs bg-purple-50 text-purple-600 font-medium px-2.5 py-1 rounded-full">
                {trip.travel_style}
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </Link>
  );
};

// ─── Main Dashboard ───
const Dashboard = () => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboardData = async () => {
      const token = localStorage.getItem('token');
      const currentToken = token || 'guest_token';
      if (!token) {
        localStorage.setItem('token', 'guest_token');
      }
      try {
        const [userRes, tripsRes] = await Promise.all([
          axios.get(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${currentToken}` } }),
          axios.get(`${API_BASE}/trips/`, { headers: { Authorization: `Bearer ${currentToken}` } }),
        ]);
        setUser(userRes.data);
        setTrips(tripsRes.data);
      } catch (error) {
        console.error('Error fetching dashboard', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [navigate]);

  const firstName = user?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Traveler';

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-white pt-24 pb-16">
      <div className="container mx-auto px-6 md:px-12 max-w-6xl">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6"
        >
          <div>
            <div className="flex items-center gap-2 text-accent mb-2">
              <Sparkles className="w-5 h-5" />
              <span className="text-sm font-semibold uppercase tracking-wider">VoyageAI Dashboard</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-zinc-900 mb-2">
              Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-purple-500">{firstName}</span> ✈️
            </h1>
            <p className="text-zinc-500 text-lg">
              {trips.length > 0
                ? `You have ${trips.length} adventure${trips.length > 1 ? 's' : ''} planned.`
                : 'Ready to plan your next adventure?'}
            </p>
          </div>
          <Link
            to="/new-trip"
            className="btn-primary shadow-lg shadow-accent/20 flex items-center gap-2 text-base px-6 py-3"
          >
            <Plus className="w-5 h-5" />
            Plan New Trip
          </Link>
        </motion.div>

        {/* Stats Row */}
        {trips.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-3 gap-4 mb-10"
          >
            {[
              { label: 'Total Trips', value: trips.length, icon: '🗺️' },
              { label: 'Countries', value: [...new Set(trips.map(t => t.country).filter(Boolean))].length || trips.length, icon: '🌍' },
              {
                label: 'Total Days',
                value: trips.reduce((sum, t) => {
                  if (!t.start_date || !t.end_date) return sum;
                  return sum + Math.ceil((new Date(t.end_date).getTime() - new Date(t.start_date).getTime()) / (1000 * 60 * 60 * 24)) + 1;
                }, 0),
                icon: '📅'
              },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15 + i * 0.05 }}
                className="bg-white rounded-2xl p-5 border border-zinc-100 shadow-sm text-center"
              >
                <div className="text-2xl mb-1">{stat.icon}</div>
                <div className="text-2xl font-bold text-zinc-900">{stat.value}</div>
                <div className="text-xs text-zinc-500 font-medium">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Trips Grid */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-zinc-900">Your Adventures</h2>
          {trips.length > 0 && (
            <span className="text-sm text-zinc-400">{trips.length} trip{trips.length > 1 ? 's' : ''} planned</span>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-3xl overflow-hidden border border-zinc-100 animate-pulse">
                <div className="h-44 bg-zinc-200" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-zinc-200 rounded w-3/4" />
                  <div className="h-3 bg-zinc-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : trips.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl p-16 text-center border-2 border-dashed border-zinc-200 shadow-sm"
          >
            <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Compass className="w-10 h-10 text-accent" />
            </div>
            <h3 className="text-2xl font-bold text-zinc-800 mb-3">No trips planned yet</h3>
            <p className="text-zinc-500 mb-8 max-w-sm mx-auto text-lg">
              Start your journey by creating an AI-powered itinerary. Our Gemini AI will craft the perfect plan.
            </p>
            <Link to="/new-trip" className="btn-primary inline-flex items-center gap-2 text-lg px-8 py-4 shadow-lg shadow-accent/25">
              <Sparkles className="w-5 h-5" />
              Create My First Trip
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trips.map((trip, i) => (
              <motion.div
                key={trip.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <TripCard trip={trip} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
