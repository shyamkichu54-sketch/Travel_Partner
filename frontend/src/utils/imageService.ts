/**
 * imageService.ts
 *
 * Provides real, location-specific images using:
 * 1. Wikipedia REST API  — actual landmark photos, free, no API key
 * 2. Pre-mapped Unsplash CDN URLs — high quality, permanent Unsplash images for common destinations
 * 3. Fallback style-based/scenic Unsplash URLs — robust, non-rate-limited fallback
 */

import { getDestinationPhotos } from './imageMapper';

/** Fetch the Wikipedia thumbnail for a place. Returns null if not found. */
export const getWikipediaImage = async (query: string): Promise<string | null> => {
  try {
    // Wikipedia API expects exact article titles.
    // Let's clean query and replace spaces with underscores.
    const cleanedQuery = query.split(',')[0].trim(); // Get city name first
    const encoded = encodeURIComponent(cleanedQuery);
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encoded}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      // Try with full query if city name alone failed
      const fullEncoded = encodeURIComponent(query.trim());
      const res2 = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${fullEncoded}`, { headers: { Accept: 'application/json' } });
      if (!res2.ok) return null;
      const data2 = await res2.json();
      return data2?.originalimage?.source || data2?.thumbnail?.source || null;
    }
    const data = await res.json();
    return data?.originalimage?.source || data?.thumbnail?.source || null;
  } catch {
    return null;
  }
};

/**
 * Returns the best available image URL for a destination.
 * First tries Wikipedia (real photo of that specific place),
 * then falls back to our curated Unsplash mapping.
 */
export const getDestinationImage = async (
  destination: string,
  extras: string[] = [],
  _width = 1200,
  _height = 800,
  _sig = 0
): Promise<string> => {
  // Try Wikipedia first (clean destination name)
  const wikiImg = await getWikipediaImage(destination);
  if (wikiImg) return wikiImg;

  // Fallback to our curated image mapper
  const style = extras.find(e => ['adventure', 'relaxing', 'cultural', 'nightlife', 'family'].includes(e.toLowerCase())) || 'adventure';
  const country = extras.find(e => e.toLowerCase() !== destination.toLowerCase() && e !== style);
  
  const photos = getDestinationPhotos(destination, country, style);
  return photos.hero;
};

/**
 * Synchronous fallback for places where we cannot await.
 * Uses the curated image mapping.
 */
export const getStaticImageUrl = (
  keywords: string[],
  width = 1200,
  height = 800,
  sig = 0
): string => {
  const dest = keywords[0] || 'travel';
  const country = keywords[1] || '';
  const extras = keywords.slice(2).filter(Boolean);

  // If we have a specific sub-topic (e.g. food, hotel, landmark, metro), query LoremFlickr directly for a highly relevant image!
  const hasTopic = extras.some(e => 
    ['landmark', 'food', 'cuisine', 'nature', 'nightlife', 'hotel', 'resort', 'airport', 'metro', 'transit', 'train', 'bus', 'safety', 'budget', 'thrift'].includes(e.toLowerCase())
  );

  if (hasTopic) {
    const cleanTags = Array.from(new Set([dest, country, ...extras]))
      .filter(k => k && k.toLowerCase() !== 'unknown')
      .map(k => k.toLowerCase().replace(/[^a-z0-9]/g, ''))
      .join(',');
    return `https://loremflickr.com/${width}/${height}/${cleanTags}?lock=${sig}`;
  }

  // Otherwise, use curated mappings if available
  const style = keywords.find(k => ['adventure', 'relaxing', 'cultural', 'nightlife', 'family'].includes(k.toLowerCase())) || 'adventure';
  const photos = getDestinationPhotos(dest, country, style);
  
  if (sig > 0 && photos.gallery && photos.gallery.length > 0) {
    const idx = sig % photos.gallery.length;
    return photos.gallery[idx];
  }
  return photos.hero;
};
