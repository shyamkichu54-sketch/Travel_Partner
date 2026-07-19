import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE } from '../config';
import {
  ArrowRight,
  MapPin,
  Calendar,
  Compass,
  Zap,
  Sparkles,
  BrainCircuit,
  Wallet,
  Globe,
  Lock,
  ClipboardList,
  Plane,
  CheckCircle2,
} from 'lucide-react';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const } },
};

/* ─────────────── Feature Cards Data ─────────────── */
const features = [
  {
    icon: <Zap className="w-6 h-6 text-accent" />,
    title: 'Real-time AI Streaming',
    description:
      'Watch your perfect itinerary appear word-by-word — like ChatGPT, but for travel. No waiting, no loading screens.',
    bg: 'bg-blue-50',
  },
  {
    icon: <BrainCircuit className="w-6 h-6 text-accent" />,
    title: 'Hyper-Personalized Plans',
    description:
      'From dietary needs to hidden-gem preferences, VoyageAI adapts every recommendation specifically to you.',
    bg: 'bg-purple-50',
  },
  {
    icon: <Wallet className="w-6 h-6 text-accent" />,
    title: 'Smart Budget Tracking',
    description:
      'AI-driven cost estimations for accommodation, food, transport, and activities — tailored to your budget tier.',
    bg: 'bg-green-50',
  },
  {
    icon: <Globe className="w-6 h-6 text-accent" />,
    title: 'Global Destination Coverage',
    description:
      "Whether you're exploring Tokyo's backstreets or hiking Patagonia, VoyageAI has up-to-date intel on every corner of the globe.",
    bg: 'bg-orange-50',
  },
  {
    icon: <Lock className="w-6 h-6 text-accent" />,
    title: 'Secure & Private',
    description:
      "JWT-based authentication and bcrypt password hashing keep your account and travel data fully protected.",
    bg: 'bg-red-50',
  },
  {
    icon: <ClipboardList className="w-6 h-6 text-accent" />,
    title: 'Saved Trip History',
    description:
      "All your generated itineraries are saved to your personal dashboard so you can revisit or share them anytime.",
    bg: 'bg-yellow-50',
  },
];

/* ─────────────── How It Works Steps ─────────────── */
const steps = [
  {
    number: '01',
    icon: <MapPin className="w-7 h-7 text-white" />,
    title: 'Tell Us Your Dream',
    description:
      'Enter your destination, travel dates, budget range, and interests — whether you love street food, museums, or adventure sports.',
    color: 'from-accent to-blue-600',
  },
  {
    number: '02',
    icon: <BrainCircuit className="w-7 h-7 text-white" />,
    title: 'AI Crafts Your Journey',
    description:
      'Our GPT-powered engine processes your preferences and generates a hyper-personalized, day-by-day itinerary in real time.',
    color: 'from-purple-500 to-pink-500',
  },
  {
    number: '03',
    icon: <ClipboardList className="w-7 h-7 text-white" />,
    title: 'Review & Refine',
    description:
      'Read through your itinerary. Not happy with a section? Hit Regenerate and get a fresh plan in seconds.',
    color: 'from-emerald-500 to-teal-600',
  },
  {
    number: '04',
    icon: <Plane className="w-7 h-7 text-white" />,
    title: 'Pack & Go!',
    description:
      'Print your itinerary, share it with travel companions, or access it on the go — your adventure starts here.',
    color: 'from-orange-500 to-amber-500',
  },
];

const getIPCity = async (): Promise<string> => {
  try {
    const response = await fetch('https://ipapi.co/json/');
    if (response.ok) {
      const data = await response.json();
      if (data.city) {
        return data.country_name ? `${data.city}, ${data.country_name}` : data.city;
      }
    }
  } catch (err) {
    console.error('Error fetching IP-based location:', err);
  }
  return '';
};

const getCurrentCity = async (): Promise<string> => {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      getIPCity().then(resolve);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          // Use OpenStreetMap Nominatim for reverse geocoding
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
            {
              headers: {
                'Accept-Language': 'en',
              }
            }
          );
          if (response.ok) {
            const data = await response.json();
            const address = data.address || {};
            const city = address.city || address.town || address.village || address.suburb || address.county || '';
            const country = address.country || '';
            if (city) {
              resolve(country ? `${city}, ${country}` : city);
              return;
            }
          }
        } catch (err) {
          console.error('Error reverse geocoding coordinates:', err);
        }
        // Fallback to IP geolocation if geocoding fails
        const ipCity = await getIPCity();
        resolve(ipCity);
      },
      async (error) => {
        console.warn('Geolocation error:', error);
        // Fallback to IP geolocation if permission denied or error
        const ipCity = await getIPCity();
        resolve(ipCity);
      },
      { timeout: 5000 }
    );
  });
};

/* ─────────────── Main Component ─────────────── */
const LandingPage = () => {
  const [destination, setDestination] = useState('Kyoto, Japan');
  const [startDate, setStartDate] = useState('2026-10-12');
  const [endDate, setEndDate] = useState('2026-10-20');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('Generating...');
  const navigate = useNavigate();

  const handleGenerateMagic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination.trim() || !startDate || !endDate) {
      alert('Please enter a destination and choose travel dates.');
      return;
    }

    setIsLoading(true);
    setLoadingText('Detecting location...');

    let currentCity = '';
    try {
      currentCity = await getCurrentCity();
    } catch (error) {
      console.error('Failed to detect location:', error);
    }

    setLoadingText('Creating itinerary...');
    const token = localStorage.getItem('token') || 'guest_token';
    if (!localStorage.getItem('token')) {
      localStorage.setItem('token', 'guest_token');
    }

    try {
      const tripData = {
        destination: destination.trim(),
        start_date: startDate,
        end_date: endDate,
        budget: 'Moderate',
        travel_style: 'Cultural',
        interests: [],
        starting_from: currentCity || '',
        country: '',
      };

      const response = await axios.post(`${API_BASE}/trips/`, tripData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      navigate(`/itinerary/${response.data.id}`);
    } catch (error) {
      console.error(error);
      alert('Failed to generate trip. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="overflow-hidden">

      {/* ── Hero Section ── */}
      <section className="relative min-h-screen flex items-center justify-center pt-20 pb-16 md:pt-32">
        {/* Abstract Background */}
        <div className="absolute inset-0 -z-10 bg-zinc-50 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-accent/10 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-pulse"></div>
          <div className="absolute top-1/3 right-1/4 w-[600px] h-[600px] bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-50"></div>
          <div className="absolute -bottom-32 left-1/2 w-[800px] h-[800px] bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-60"></div>
        </div>

        <div className="container mx-auto px-6 md:px-12">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="max-w-4xl mx-auto text-center"
          >
            <motion.div variants={itemVariants} className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-8 text-sm font-medium text-zinc-800">
              <Sparkles className="w-4 h-4 text-accent" />
              <span>VoyageAI 2.0 is now live</span>
            </motion.div>

            <motion.h1 variants={itemVariants} className="text-5xl md:text-7xl font-bold tracking-tight text-zinc-900 mb-6 leading-tight">
              Plan Smarter. <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-purple-500">
                Travel Better.
              </span>
            </motion.h1>

            <motion.p variants={itemVariants} className="text-lg md:text-xl text-zinc-600 mb-10 max-w-2xl mx-auto leading-relaxed">
              Experience the future of travel planning. Our intelligent AI crafts hyper-personalized itineraries in seconds, taking the stress out of your next adventure.
            </motion.p>

            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/dashboard" className="btn-primary w-full sm:w-auto text-lg px-8 py-4">
                Start Planning <ArrowRight className="w-5 h-5" />
              </Link>
              <button
                onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                className="btn-outline w-full sm:w-auto text-lg px-8 py-4 cursor-pointer"
              >
                See How It Works
              </button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ── Interactive Search Mockup ── */}
      <section className="py-20 relative">
        <div className="container mx-auto px-6 md:px-12">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="glass rounded-3xl p-2 md:p-4 max-w-5xl mx-auto shadow-2xl relative z-10"
          >
            <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-zinc-100">
              <div className="border-b border-zinc-100 px-6 py-4 flex items-center justify-between bg-zinc-50/50">
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-400"></div>
                  <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                  <div className="w-3 h-3 rounded-full bg-green-400"></div>
                </div>
                <div className="text-xs font-mono text-zinc-400">voyageai-planner</div>
              </div>
              <form onSubmit={handleGenerateMagic} className="p-8 md:p-12 grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2">
                  <h3 className="text-2xl font-bold text-zinc-900 mb-6">Where to next?</h3>
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 p-4 border border-zinc-200 rounded-xl bg-zinc-50 focus-within:ring-2 focus-within:ring-accent focus-within:border-transparent transition-all">
                      <MapPin className="text-accent flex-shrink-0" />
                      <div className="flex-grow">
                        <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider block mb-1">Destination</label>
                        <input
                          type="text"
                          required
                          value={destination}
                          onChange={(e) => setDestination(e.target.value)}
                          className="text-lg text-zinc-900 font-medium bg-transparent border-none outline-none w-full p-0 focus:ring-0 focus:outline-none"
                          placeholder="e.g. Kyoto, Japan"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-4 p-4 border border-zinc-200 rounded-xl bg-zinc-50 focus-within:ring-2 focus-within:ring-accent focus-within:border-transparent transition-all">
                      <Calendar className="text-accent flex-shrink-0" />
                      <div className="flex-grow grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider block mb-1">Start Date</label>
                          <input
                            type="date"
                            required
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="text-base text-zinc-900 font-medium bg-transparent border-none outline-none w-full p-0 focus:ring-0 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider block mb-1">End Date</label>
                          <input
                            type="date"
                            required
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="text-base text-zinc-900 font-medium bg-transparent border-none outline-none w-full p-0 focus:ring-0 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col justify-end">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="btn-primary w-full py-4 text-lg shadow-lg shadow-accent/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>{loadingText}</span>
                      </>
                    ) : (
                      <>
                        <span>Generate Magic ✨</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Features Section ── */}
      <section id="features" className="py-28 bg-white">
        <div className="container mx-auto px-6 md:px-12">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="text-center max-w-3xl mx-auto mb-20"
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 text-accent text-sm font-semibold mb-4">
              <Sparkles className="w-4 h-4" /> Platform Features
            </span>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-zinc-900 mb-4">
              Intelligent by Design
            </h2>
            <p className="text-lg text-zinc-500 leading-relaxed">
              Every feature is crafted to provide a seamless, premium travel planning experience — from the moment you type your destination.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                whileHover={{ y: -6, scale: 1.01 }}
                className="bg-white p-8 rounded-3xl border border-zinc-100 shadow-sm hover:shadow-xl transition-all duration-300 group"
              >
                <div className={`w-14 h-14 ${f.bg} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  {f.icon}
                </div>
                <h3 className="text-xl font-bold text-zinc-900 mb-3">{f.title}</h3>
                <p className="text-zinc-500 leading-relaxed">{f.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works Section ── */}
      <section id="how-it-works" className="py-28 bg-zinc-50 relative overflow-hidden">
        {/* Decorative background blobs */}
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-accent/5 rounded-full filter blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-100 rounded-full filter blur-3xl translate-y-1/2 -translate-x-1/4 pointer-events-none" />

        <div className="container mx-auto px-6 md:px-12 relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="text-center max-w-3xl mx-auto mb-20"
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-100 text-purple-700 text-sm font-semibold mb-4">
              <Compass className="w-4 h-4" /> The Process
            </span>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-zinc-900 mb-4">
              From Idea to Itinerary — In Seconds
            </h2>
            <p className="text-lg text-zinc-500 leading-relaxed">
              Four simple steps stand between you and your dream vacation, fully planned and ready to go.
            </p>
          </motion.div>

          {/* Steps Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {steps.map((step, i) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, x: i % 2 === 0 ? -30 : 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.15 }}
                className="flex gap-6 bg-white p-8 rounded-3xl border border-zinc-100 shadow-sm hover:shadow-xl transition-all duration-300 group"
              >
                {/* Step Number + Icon */}
                <div className="flex-shrink-0">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300`}>
                    {step.icon}
                  </div>
                </div>

                {/* Text */}
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1 block">Step {step.number}</span>
                  <h3 className="text-xl font-bold text-zinc-900 mb-2">{step.title}</h3>
                  <p className="text-zinc-500 leading-relaxed">{step.description}</p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* CTA row after steps */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="mt-16 text-center"
          >
            <div className="inline-flex items-center gap-3 bg-white border border-zinc-200 rounded-2xl px-6 py-4 shadow-sm mb-8">
              <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
              <span className="text-zinc-700 font-medium">No credit card required. Start planning for free.</span>
            </div>
            <br />
            <Link to="/dashboard" className="btn-primary text-lg px-10 py-4 inline-flex shadow-lg shadow-accent/25">
              Create My First Trip <ArrowRight className="w-5 h-5" />
            </Link>
          </motion.div>
        </div>
      </section>

    </div>
  );
};

export default LandingPage;
