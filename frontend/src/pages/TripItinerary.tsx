import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import axios from 'axios';
import {
  Share2,
  Compass,
  Printer,
  Calendar,
  DollarSign,
  Activity,
  RefreshCw,
  MapPin,
  Sparkles,
  ArrowLeft,
  Camera,
  Navigation2,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getWikipediaImage, getStaticImageUrl } from '../utils/imageService';

const API_BASE = 'http://localhost:8000/api/v1';

// ──────────────────────────────────────────────────────────────────────────────
// Image resolution: Wikipedia first, then Unsplash Source
// ──────────────────────────────────────────────────────────────────────────────

/** React hook — resolves a Wikipedia image, falling back to Unsplash Source */
const useLocationImage = (
  primaryQuery: string,
  keywords: string[],
  sig: number,
  width = 1200,
  height = 800,
  allowWikipedia = false
) => {
  const [src, setSrc] = useState<string>('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSrc('');
    setLoaded(false);
    let cancelled = false;

    if (allowWikipedia) {
      getWikipediaImage(primaryQuery).then((wikiUrl) => {
        if (cancelled) return;
        if (wikiUrl) {
          setSrc(wikiUrl);
        } else {
          setSrc(getStaticImageUrl(keywords, width, height, sig));
        }
      });
    } else {
      setSrc(getStaticImageUrl(keywords, width, height, sig));
    }

    return () => { cancelled = true; };
  }, [primaryQuery, sig, allowWikipedia]);

  return { src, loaded, setLoaded };
};

// ──────────────────────────────────────────────────────────────────────────────
// Section configuration
// ──────────────────────────────────────────────────────────────────────────────
interface SectionCfg {
  icon: string;
  extras: string[];   // extra keywords appended to destination for this section
  sig: number;        // base sig to ensure uniqueness across sections
}

const SECTION_MAP: Record<string, SectionCfg> = {
  'Destination Overview': { icon: '✨', extras: ['landmark', 'skyline'], sig: 100 },
  'Overview':             { icon: '✨', extras: ['landscape', 'city'], sig: 110 },
  'Best Time To Visit':   { icon: '☀️', extras: ['seasons', 'outdoor'], sig: 200 },
  'Weather':              { icon: '☀️', extras: ['nature', 'sky'], sig: 210 },
  'Essential Information':{ icon: 'ℹ️', extras: ['culture', 'street'], sig: 300 },
  'Information':          { icon: 'ℹ️', extras: ['plaza', 'city center'], sig: 310 },
  'Getting There':        { icon: '✈️', extras: ['airport', 'train station'], sig: 400 },
  'Transportation':       { icon: '🚗', extras: ['metro', 'transit'], sig: 410 },
  'Accommodation':        { icon: '🏨', extras: ['hotel', 'resort'], sig: 500 },
  'Day-by-Day Itinerary': { icon: '📅', extras: ['sightseeing', 'explore'], sig: 600 },
  'Itinerary':            { icon: '📅', extras: ['travel', 'discovery'], sig: 610 },
  'Dining':               { icon: '🍽️', extras: ['restaurant', 'food'], sig: 700 },
  'Cuisine':              { icon: '🍽️', extras: ['street food', 'market'], sig: 710 },
  'Hidden Gems':          { icon: '💎', extras: ['hidden', 'alley', 'secret'], sig: 800 },
  'Local Tips':           { icon: '💡', extras: ['bazaar', 'locals', 'market'], sig: 900 },
  'Travel & Safety Tips': { icon: '🛡️', extras: ['safety', 'travel'], sig: 1000 },
  'Safety':               { icon: '🛡️', extras: ['travel', 'protection'], sig: 1010 },
  'Budget':               { icon: '💰', extras: ['thrift', 'economy', 'coins'], sig: 1100 },
};

const getTextFromChildren = (children: any): string => {
  if (!children) return '';
  if (typeof children === 'string') return children;
  if (Array.isArray(children)) {
    return children.map(c => getTextFromChildren(c)).join('');
  }
  if (children.props && children.props.children) {
    return getTextFromChildren(children.props.children);
  }
  return String(children);
};

const getSectionCfg = (text: string): SectionCfg => {
  const lowerText = text.toLowerCase();
  for (const [key, cfg] of Object.entries(SECTION_MAP)) {
    if (lowerText.includes(key.toLowerCase())) return cfg;
  }
  const fallbackSig = text.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 9000 + 1000;
  return { icon: '🗺️', extras: ['travel', 'explore'], sig: fallbackSig };
};

// ──────────────────────────────────────────────────────────────────────────────
// Helper: format dates
// ──────────────────────────────────────────────────────────────────────────────
const formatDateRange = (start: string, end: string) => {
  if (!start || !end) return '';
  const diffTime = Math.abs(new Date(end).getTime() - new Date(start).getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return `${diffDays} Day${diffDays > 1 ? 's' : ''}`;
};

// ──────────────────────────────────────────────────────────────────────────────
// LocationImage: single image card fetched via Wikipedia → Unsplash fallback
// ──────────────────────────────────────────────────────────────────────────────
const LocationImage = ({
  query,
  keywords,
  sig,
  className = '',
  label,
}: {
  query: string;
  keywords: string[];
  sig: number;
  className?: string;
  label?: string;
}) => {
  const { src, loaded, setLoaded } = useLocationImage(query, keywords, sig, 600, 400, false);

  return (
    <div className={`relative overflow-hidden bg-zinc-200 group ${className}`}>
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      {src && (
        <img
          src={src}
          alt={query}
          className={`w-full h-full object-cover transition-all duration-700 group-hover:scale-110 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setLoaded(true)}
          onError={(e) => {
            e.currentTarget.src = getStaticImageUrl(keywords, 600, 400, sig + 999);
            setLoaded(true);
          }}
          loading="lazy"
        />
      )}
      {label && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      )}
      {label && (
        <div className="absolute bottom-2 left-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <span className="text-[10px] text-white font-medium bg-black/50 px-2 py-0.5 rounded-full backdrop-blur-sm line-clamp-1">
            {label}
          </span>
        </div>
      )}
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// LocationGallery — 4 photos, each fetched from Wikipedia for this specific place
// ──────────────────────────────────────────────────────────────────────────────
const LocationGallery = ({
  destination,
  country,
}: {
  destination: string;
  country?: string;
}) => {
  const base = country ? `${destination}, ${country}` : destination;

  const slots = [
    { query: `${base} landmark`,     keywords: [destination, country || '', 'landmark', 'architecture'], sig: 11 },
    { query: `${base} food`,         keywords: [destination, country || '', 'street food', 'cuisine'], sig: 22 },
    { query: `${base} nature`,       keywords: [destination, country || '', 'nature', 'scenic'], sig: 33 },
    { query: `${base} nightlife`,    keywords: [destination, country || '', 'night', 'lights'], sig: 44 },
  ];

  return (
    <div className="mb-10">
      <div className="flex items-center gap-2 mb-4">
        <Camera className="w-4 h-4 text-accent" />
        <span className="text-sm font-semibold text-zinc-500 uppercase tracking-wider">
          Photos from {destination}
        </span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {slots.map((slot, i) => (
          <LocationImage
            key={i}
            query={slot.query}
            keywords={slot.keywords.filter(Boolean)}
            sig={slot.sig}
            className="rounded-2xl h-32 md:h-44 shadow-md cursor-pointer"
            label={slot.query}
          />
        ))}
      </div>
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// StartingLocationBanner — full-width banner showing departure city photo
// ──────────────────────────────────────────────────────────────────────────────
const StartingLocationBanner = ({
  startingFrom,
  destination,
}: {
  startingFrom?: string | null;
  destination: string;
}) => {
  const from = startingFrom || destination;
  // Sig derived from the city name so it's always unique vs. destination hero
  const sig = from.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 4000 + 5000;
  const { src, loaded, setLoaded } = useLocationImage(
    from,
    [from, 'city', 'landmark'],
    sig,
    1400,
    500,
    true
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.15 }}
      className="relative w-full rounded-3xl overflow-hidden shadow-xl mb-6 group"
      style={{ height: '200px' }}
    >
      {!loaded && (
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-200 to-zinc-300 flex items-center justify-center">
          <div className="w-7 h-7 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      {src && (
        <img
          src={src}
          alt={from}
          className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 group-hover:scale-105 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          loading="lazy"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
      <div className="absolute inset-0 flex items-center px-8 gap-5">
        <div className="bg-white/20 backdrop-blur-sm p-3 rounded-2xl border border-white/30 flex-shrink-0">
          <Navigation2 className="w-6 h-6 text-white" />
        </div>
        <div>
          <p className="text-white/70 text-xs uppercase tracking-widest font-semibold mb-0.5">
            Journey Starts From
          </p>
          <h2 className="text-white text-2xl md:text-3xl font-extrabold tracking-tight">{from}</h2>
        </div>
        <div className="ml-auto hidden md:flex items-center gap-2 text-white/60">
          <ArrowRight className="w-5 h-5" />
          <span className="text-sm font-medium">{destination}</span>
        </div>
      </div>
    </motion.div>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// SectionImage — per-section image with Wikipedia fetch
// ──────────────────────────────────────────────────────────────────────────────
const SectionImage = ({
  destination,
  country,
  sectionText,
  cfg,
  uniqueSig,
}: {
  destination: string;
  country?: string;
  sectionText: string;
  cfg: SectionCfg;
  uniqueSig: number;
}) => {
  const wikiQuery = `${destination} ${cfg.extras[0] || 'landmark'}`;
  const keywords = [destination, country || '', ...cfg.extras].filter(Boolean);
  const { src, loaded, setLoaded } = useLocationImage(wikiQuery, keywords, uniqueSig, 1200, 250, false);
  const flickrHref = `https://www.flickr.com/search/?text=${encodeURIComponent(destination + ' ' + cfg.extras.join(' '))}`;

  return (
    <div className="rounded-2xl overflow-hidden h-[160px] w-full shadow-md relative group">
      {!src && (
        <div className="absolute inset-0 bg-zinc-200 animate-pulse" />
      )}
      {src && (
        <img
          src={src}
          alt={`${destination} - ${sectionText}`}
          className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          loading="lazy"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
      <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <a
          href={flickrHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-[10px] text-white font-medium bg-black/50 px-2 py-1 rounded-full backdrop-blur-sm hover:bg-black/70"
        >
          <ExternalLink className="w-2.5 h-2.5" /> Photos
        </a>
      </div>
      <div className="absolute bottom-3 left-3">
        <span className="text-[11px] text-white font-semibold bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-full">
          {destination} · {sectionText}
        </span>
      </div>
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// HeroImage — destination hero banner
// ──────────────────────────────────────────────────────────────────────────────
const HeroImage = ({
  destination,
  country,
}: {
  destination: string;
  country?: string;
}) => {
  const wikiQuery = country ? `${destination}, ${country}` : destination;
  const keywords = [destination, country || '', 'landmark', 'skyline'].filter(Boolean);
  const heroSig = destination.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 3000;
  const { src, loaded, setLoaded } = useLocationImage(wikiQuery, keywords, heroSig, 1600, 900, true);

  return (
    <>
      {!loaded && (
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-200 to-zinc-300 flex items-center justify-center">
          <div className="text-center">
            <div className="w-10 h-10 border-3 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-zinc-500 text-sm">Loading destination photo...</p>
          </div>
        </div>
      )}
      {src && (
        <img
          src={src}
          alt={destination}
          className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 group-hover:scale-105 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
        />
      )}
    </>
  );
};

// ──────────────────────────────────────────────────────────────────────────────
// Main TripItinerary
// ──────────────────────────────────────────────────────────────────────────────
const TripItinerary = () => {
  const { id } = useParams<{ id: string }>();
  const [trip, setTrip] = useState<any>(null);
  const [content, setContent] = useState('');
  const [isGenerating, setIsGenerating] = useState(true);
  const [copySuccess, setCopySuccess] = useState(false);
  const navigate = useNavigate();
  const contentRef = useRef('');

  const generateStream = useCallback(async (tripData: any, signal?: AbortSignal) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      setIsGenerating(true);
      setContent('');
      contentRef.current = '';

      const response = await fetch(`${API_BASE}/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(tripData),
        signal,
      });

      if (!response.body) throw new Error('No response body');
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;

      while (!done) {
        if (signal?.aborted) break;
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          for (const line of chunk.split('\n\n')) {
            if (!line.startsWith('data: ')) continue;
            const dataStr = line.replace('data: ', '');
            if (dataStr === '[DONE]') { done = true; break; }
            try {
              const obj = JSON.parse(dataStr);
              if (obj.content) {
                contentRef.current += obj.content;
                if (!signal?.aborted) setContent(contentRef.current);
              }
            } catch { /* ignore parse errors */ }
          }
        }
      }

      if (signal?.aborted) return;
      setIsGenerating(false);
      const token2 = localStorage.getItem('token');
      await axios.put(
        `${API_BASE}/trips/${id}/itinerary`,
        { content: contentRef.current },
        { headers: { Authorization: `Bearer ${token2}` } }
      );
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('Stream error', error);
        setIsGenerating(false);
      }
    }
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      const token = localStorage.getItem('token');
      const currentToken = token || 'guest_token';
      if (!token) {
        localStorage.setItem('token', 'guest_token');
      }
      try {
        const { data } = await axios.get(`${API_BASE}/trips/${id}`, {
          headers: { Authorization: `Bearer ${currentToken}` },
        });
        if (controller.signal.aborted) return;
        setTrip(data);
        if (data.itinerary?.content) {
          setContent(data.itinerary.content);
          setIsGenerating(false);
        } else {
          await generateStream(data, controller.signal);
        }
      } catch {
        setIsGenerating(false);
      }
    })();
    return () => controller.abort();
  }, [id, navigate, generateStream]);

  const handleRegenerate = async () => {
    if (!trip || isGenerating) return;
    const token = localStorage.getItem('token');
    if (!token) return;
    await axios.put(`${API_BASE}/trips/${id}/itinerary`, { content: '' }, {
      headers: { Authorization: `Bearer ${token}` },
    });
    await generateStream(trip);
  };

  const handleShare = async () => {
    if (!trip) return;
    if (navigator.share) {
      await navigator.share({ title: `Journey to ${trip.destination}`, url: window.location.href });
    } else {
      await navigator.clipboard.writeText(window.location.href);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  // Track section render index for unique sigs
  let sectionIdx = 0;

  // ── Custom Markdown Renderers ──
  const customRenderers = {
    h1: ({ children }: any) => (
      <h1 className="text-3xl md:text-4xl font-extrabold text-zinc-900 mb-6 mt-8 tracking-tight leading-tight">
        {children}
      </h1>
    ),
    h2: ({ children }: any) => {
      const text = getTextFromChildren(children);
      const cfg = getSectionCfg(text);
      const uniqueSig = cfg.sig + sectionIdx++ * 7;
      
      const visualSections = [
        'destination overview',
        'overview',
        'best time to visit',
        'weather',
        'getting there',
        'transportation',
        'accommodation',
        'dining',
        'cuisine',
      ];
      const showImage = visualSections.some(vs => text.toLowerCase().includes(vs));

      return (
        <div className="mt-12 mb-6">
          <h2 className="text-2xl font-bold text-zinc-900 pb-3 border-b-2 border-accent/20 flex items-center gap-3 mb-4">
            <span className="text-2xl">{cfg.icon}</span>
            <span>{children}</span>
          </h2>
          {trip && showImage && (
            <SectionImage
              destination={trip.destination}
              country={trip.country}
              sectionText={text}
              cfg={cfg}
              uniqueSig={uniqueSig}
            />
          )}
        </div>
      );
    },
    h3: ({ children }: any) => {
      const text = getTextFromChildren(children);
      const isDayHeading = /day\s+\d+/i.test(text);

      if (isDayHeading && trip) {
        const match = text.match(/day\s+(\d+)/i);
        const dayNum = match ? parseInt(match[1]) : 1;
        const uniqueSig = 2000 + dayNum * 13;
        
        return (
          <div className="mt-8 mb-4">
            <h3 className="text-xl font-bold text-zinc-900 flex items-center gap-2 mb-3">
              <span className="w-1.5 h-6 bg-accent rounded-full inline-block flex-shrink-0" />
              <span>{children}</span>
            </h3>
            <div className="rounded-2xl overflow-hidden h-[150px] w-full shadow-md relative group mb-4 border border-zinc-100">
              <img
                src={`https://loremflickr.com/1000/350/${encodeURIComponent(trip.destination.toLowerCase().replace(/[^a-z0-9]/g, ''))},explore,travel?lock=${uniqueSig}`}
                alt={text}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-4">
                <span className="text-xs text-white font-semibold bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-full">
                  {text}
                </span>
              </div>
            </div>
          </div>
        );
      }

      return (
        <h3 className="text-xl font-bold text-zinc-800 mt-8 mb-4 flex items-center gap-2">
          <span className="w-1.5 h-6 bg-accent rounded-full inline-block flex-shrink-0" />
          <span>{children}</span>
        </h3>
      );
    },
    h4: ({ children }: any) => (
      <h4 className="text-base font-bold text-zinc-700 mt-4 mb-2 flex items-center gap-2">
        <span className="w-1 h-4 bg-purple-400 rounded-full inline-block flex-shrink-0" />
        <span>{children}</span>
      </h4>
    ),
    p: ({ children }: any) => (
      <p className="text-zinc-600 leading-relaxed my-4 text-base md:text-lg">{children}</p>
    ),
    ul: ({ children }: any) => <ul className="my-4 pl-2 space-y-2">{children}</ul>,
    ol: ({ children }: any) => <ol className="my-4 pl-5 space-y-2 list-decimal">{children}</ol>,
    li: ({ children }: any) => (
      <li className="flex items-start gap-3 text-zinc-600 text-base md:text-lg leading-relaxed">
        <span className="text-accent mt-1.5 flex-shrink-0 text-lg">•</span>
        <span className="flex-1">{children}</span>
      </li>
    ),
    strong: ({ children }: any) => <strong className="font-semibold text-zinc-900">{children}</strong>,
    em: ({ children }: any) => <em className="italic text-zinc-500">{children}</em>,
    blockquote: ({ children }: any) => (
      <blockquote className="border-l-4 border-accent pl-4 py-2 my-4 bg-accent/5 rounded-r-xl text-zinc-600 italic">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="my-8 border-none h-px bg-gradient-to-r from-transparent via-zinc-300 to-transparent" />,
    code: ({ inline, children }: any) =>
      inline ? (
        <code className="bg-zinc-100 text-accent px-1.5 py-0.5 rounded text-sm font-mono">{children}</code>
      ) : (
        <pre className="bg-zinc-900 text-zinc-100 p-4 rounded-xl overflow-x-auto my-4 text-sm font-mono">
          <code>{children}</code>
        </pre>
      ),
  };

  const interestsArray = trip
    ? Array.isArray(trip.interests)
      ? trip.interests
      : typeof trip.interests === 'string'
        ? trip.interests.split(',').map((i: string) => i.trim())
        : []
    : [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-white pt-24 pb-20">
      <div className="container mx-auto px-6 md:px-12 max-w-5xl">

        {/* Back Navigation */}
        <motion.button
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-zinc-500 hover:text-zinc-900 transition-colors mb-6 font-medium cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Dashboard
        </motion.button>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4"
        >
          <div>
            <div className="flex items-center gap-2 text-accent mb-2">
              <Compass className="w-5 h-5 animate-spin-slow" />
              <span className="font-bold uppercase tracking-widest text-xs">VoyageAI Itinerary</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-zinc-950">
              {trip ? `Journey to ${trip.destination}` : 'Loading Trip...'}
            </h1>
            {trip?.country && (
              <div className="flex items-center gap-1.5 mt-2 text-zinc-500">
                <MapPin className="w-4 h-4 text-accent" />
                <span className="text-sm font-medium">{trip.country}</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={handleRegenerate} className="btn-outline !py-2 px-4 shadow-sm cursor-pointer flex items-center gap-2" disabled={isGenerating}>
              <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} /> Regenerate
            </button>
            <button onClick={handleShare} className="btn-outline !py-2 px-4 shadow-sm cursor-pointer flex items-center gap-2" disabled={isGenerating}>
              <Share2 className="w-4 h-4" /> {copySuccess ? 'Copied!' : 'Share'}
            </button>
            <button className="btn-primary !py-2 px-4 shadow-md shadow-accent/20 cursor-pointer flex items-center gap-2" disabled={isGenerating} onClick={() => window.print()}>
              <Printer className="w-4 h-4" /> Print
            </button>
          </div>
        </motion.div>

        {/* ── Starting Location Banner ── */}
        {trip && trip.starting_from && trip.starting_from.toLowerCase().trim() !== trip.destination.toLowerCase().trim() && (
          <StartingLocationBanner startingFrom={trip.starting_from} destination={trip.destination} />
        )}

        {/* ── Destination Hero Banner ── */}
        {trip && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="relative w-full h-[320px] md:h-[420px] rounded-3xl overflow-hidden shadow-2xl mb-6 group"
          >
            <HeroImage destination={trip.destination} country={trip.country} />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-900/30 to-transparent" />

            {/* Status badges */}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="bg-accent/90 text-white text-xs font-bold uppercase px-3 py-1.5 rounded-full backdrop-blur-sm tracking-wider">
                ✈️ Active Trip
              </span>
              {trip.country && (
                <span className="bg-white/20 text-white text-xs font-semibold px-3 py-1.5 rounded-full backdrop-blur-sm">
                  {trip.country}
                </span>
              )}
            </div>

            {/* Photo source link */}
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <a
                href={`https://en.wikipedia.org/wiki/${encodeURIComponent(trip.destination)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs text-white bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-full hover:bg-black/70 transition-colors"
              >
                <Camera className="w-3 h-3" /> Photo via Wikipedia
              </a>
            </div>

            {/* Quick Info Grid */}
            <div className="absolute bottom-0 inset-x-0 p-8 md:p-10">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-white border-t border-white/20 pt-5">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-sm">
                    <Calendar className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-300 block uppercase tracking-wider">Duration</span>
                    <span className="text-sm font-semibold">{formatDateRange(trip.start_date, trip.end_date)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-sm">
                    <DollarSign className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-300 block uppercase tracking-wider">Budget</span>
                    <span className="text-sm font-semibold">{trip.budget}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-sm">
                    <Activity className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-300 block uppercase tracking-wider">Style</span>
                    <span className="text-sm font-semibold">{trip.travel_style}</span>
                  </div>
                </div>
                {interestsArray.length > 0 && (
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-sm">
                      <Sparkles className="w-5 h-5 text-accent" />
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-300 block uppercase tracking-wider">Interests</span>
                      <span className="text-sm font-semibold truncate max-w-[120px] block" title={interestsArray.join(', ')}>
                        {interestsArray.slice(0, 2).join(', ')}{interestsArray.length > 2 ? '...' : ''}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Destination Photo Gallery (4 real photos) ── */}
        {trip && !isGenerating && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <LocationGallery destination={trip.destination} country={trip.country} />
          </motion.div>
        )}

        {/* ── Itinerary Content ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/95 rounded-3xl p-8 md:p-14 shadow-2xl relative border border-zinc-100/80"
        >
          <AnimatePresence>
            {isGenerating && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-4 right-6 flex items-center gap-2 bg-accent/10 px-3 py-1.5 rounded-full"
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-accent" />
                </span>
                <span className="text-sm font-medium text-accent animate-pulse">
                  Gemini AI is crafting your journey...
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {isGenerating && !content && (
            <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
              <div className="relative mb-6">
                <div className="w-16 h-16 border-4 border-accent/20 rounded-full animate-spin border-t-accent" />
                <Sparkles className="w-6 h-6 text-accent absolute inset-0 m-auto" />
              </div>
              <h3 className="text-xl font-semibold text-zinc-600 mb-2">Generating your itinerary...</h3>
              <p className="text-zinc-400 text-sm text-center max-w-sm">
                Google Gemini AI is crafting a personalized travel plan just for you.
              </p>
            </div>
          )}

          <div className="prose prose-zinc prose-lg max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={customRenderers}>
              {content}
            </ReactMarkdown>
          </div>

          {isGenerating && content && (
            <span className="inline-block w-0.5 h-5 bg-accent ml-1 animate-pulse" />
          )}
        </motion.div>

        {!isGenerating && content && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-6 text-center text-zinc-400 text-sm flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-accent" />
            <span>Crafted with Google Gemini AI · Photos via Wikipedia & Unsplash · VoyageAI</span>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default TripItinerary;
