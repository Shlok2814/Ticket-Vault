import { EventType } from '@ticket-booking/shared';

// High-fidelity inline SVG posters generated with rich gradients and iconography
// These guarantee 100% uptime with zero network dependency or adblocker issues.

function generateSvgPoster(title: string, category: string, primaryColor: string, secondaryColor: string, iconEmoji: string): string {
  const cleanTitle = (title || 'TicketVault Experience').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" width="600" height="900">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${primaryColor}" />
      <stop offset="60%" stop-color="${secondaryColor}" />
      <stop offset="100%" stop-color="#050505" />
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="30%" r="60%">
      <stop offset="0%" stop-color="${primaryColor}" stop-opacity="0.8" />
      <stop offset="100%" stop-color="${secondaryColor}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="cardGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="rgba(255,255,255,0.15)" />
      <stop offset="100%" stop-color="rgba(0,0,0,0.85)" />
    </linearGradient>
  </defs>
  <rect width="600" height="900" fill="#0A0A0A" />
  <rect width="600" height="900" fill="url(#bg)" opacity="0.9" />
  <circle cx="300" cy="320" r="280" fill="url(#glow)" />
  
  <!-- Subtle Grid Lines -->
  <g stroke="rgba(255,255,255,0.05)" stroke-width="1">
    <line x1="0" y1="150" x2="600" y2="150" />
    <line x1="0" y1="300" x2="600" y2="300" />
    <line x1="0" y1="450" x2="600" y2="450" />
    <line x1="0" y1="600" x2="600" y2="600" />
    <line x1="0" y1="750" x2="600" y2="750" />
    <line x1="150" y1="0" x2="150" y2="900" />
    <line x1="300" y1="0" x2="300" y2="900" />
    <line x1="450" y1="0" x2="450" y2="900" />
  </g>

  <!-- Central Visual Symbol -->
  <circle cx="300" cy="340" r="130" fill="rgba(0,0,0,0.4)" stroke="rgba(255,255,255,0.2)" stroke-width="2" />
  <text x="300" y="375" font-family="system-ui, -apple-system, sans-serif" font-size="90" text-anchor="middle" fill="#FFFFFF">${iconEmoji}</text>

  <!-- Category Tag -->
  <rect x="210" y="90" width="180" height="38" rx="19" fill="rgba(0,0,0,0.6)" stroke="rgba(255,255,255,0.3)" stroke-width="1.5" />
  <text x="300" y="115" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="bold" letter-spacing="2" text-anchor="middle" fill="#FFFFFF">${category.toUpperCase()}</text>

  <!-- Title and Details Card -->
  <rect x="30" y="560" width="540" height="290" rx="24" fill="url(#cardGrad)" stroke="rgba(255,255,255,0.15)" stroke-width="1" />
  
  <text x="300" y="630" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="900" text-anchor="middle" fill="#FFFFFF">${cleanTitle.length > 30 ? cleanTitle.substring(0, 28) + '...' : cleanTitle}</text>
  <text x="300" y="670" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="500" letter-spacing="1" text-anchor="middle" fill="rgba(255,255,255,0.75)">TICKETVAULT EXCLUSIVE EXPERIENCE</text>
  
  <rect x="60" y="710" width="480" height="1" fill="rgba(255,255,255,0.2)" />
  
  <text x="120" y="760" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="bold" fill="#E4292A">DOLBY ATMOS 7.1</text>
  <text x="300" y="760" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="bold" text-anchor="middle" fill="#F59E0B">4K LASER HDR</text>
  <text x="480" y="760" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="bold" text-anchor="end" fill="#10B981">LIVE SELECTION</text>

  <rect x="180" y="795" width="240" height="44" rx="22" fill="#E4292A" />
  <text x="300" y="823" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="bold" text-anchor="middle" fill="#FFFFFF">RESERVE PASSES →</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const TITLE_POSTER_MAP: Record<string, string> = {
  'Chronicles of Tomorrow: IMAX Premiere': generateSvgPoster(
    'Chronicles of Tomorrow',
    'IMAX Premiere',
    '#2563EB',
    '#0F172A',
    '🎬'
  ),
  'Neon Odyssey World Tour': generateSvgPoster(
    'Neon Odyssey World Tour',
    'Live Concert',
    '#9333EA',
    '#3B0764',
    '⚡'
  ),
  'Hans Zimmer Symphony: Cinematic Masters': generateSvgPoster(
    'Hans Zimmer Symphony',
    'Grand Orchestra',
    '#D97706',
    '#451A03',
    '🎻'
  ),
  'The Phantom of the Opera: West End Musical': generateSvgPoster(
    'The Phantom of the Opera',
    'West End Musical',
    '#DC2626',
    '#450A0A',
    '🎭'
  ),
  'Super League Derby: Championship Finals': generateSvgPoster(
    'Super League Derby',
    'Championship Finals',
    '#059669',
    '#064E3B',
    '⚽'
  ),
  'A.R. Rahman: Harmony Live India Tour': generateSvgPoster(
    'A.R. Rahman: Harmony Live',
    'India Tour 2026',
    '#EA580C',
    '#431407',
    '🎵'
  ),
  'Dune: Part Three — The Prophecy (70mm IMAX)': generateSvgPoster(
    'Dune: Part Three',
    '70mm IMAX',
    '#B45309',
    '#291804',
    '🏜️'
  ),
  'Coldplay: Music of the Spheres Tour': generateSvgPoster(
    'Coldplay: Music of the Spheres',
    'Stadium Tour',
    '#06B6D4',
    '#083344',
    '🌈'
  ),
  'The Lion King: Broadway Musical': generateSvgPoster(
    'The Lion King',
    'Broadway Musical',
    '#F59E0B',
    '#78350F',
    '🦁'
  ),
  'T20 Premier Derby: Mumbai vs Bangalore': generateSvgPoster(
    'T20 Premier Derby',
    'Mumbai vs Bangalore',
    '#2563EB',
    '#1E1B4B',
    '🏏'
  ),
  'Cyberpunk 2099: Neo-Tokyo Anime Special': generateSvgPoster(
    'Cyberpunk 2099',
    'Anime Special Premiere',
    '#EC4899',
    '#500724',
    '🏙️'
  ),
  'Stand-Up All-Stars: Live Arena Gala': generateSvgPoster(
    'Stand-Up All-Stars',
    'Live Arena Gala',
    '#EAB308',
    '#422006',
    '🎙️'
  ),
  'ICC Men\'s Cricket World Cup Final': generateSvgPoster(
    'ICC Men\'s World Cup Final',
    'Championship Match',
    '#0284C7',
    '#0C4A6E',
    '🏆'
  ),
  'Les Misérables: Royal West End Production': generateSvgPoster(
    'Les Misérables',
    'Royal West End',
    '#B91C1C',
    '#450A0A',
    '🇫🇷'
  )
};

export const CATEGORY_POSTER_MAP: Record<string, string> = {
  [EventType.MOVIE]: generateSvgPoster('Cinema Premiere', 'Feature Film', '#2563EB', '#0F172A', '🎬'),
  [EventType.CONCERT]: generateSvgPoster('Live Arena Show', 'Concert Experience', '#9333EA', '#3B0764', '🎵'),
  [EventType.THEATRE]: generateSvgPoster('West End Production', 'Theatre & Musicals', '#DC2626', '#450A0A', '🎭'),
  [EventType.SPORTS]: generateSvgPoster('Championship Clash', 'Live Stadium Sports', '#059669', '#064E3B', '🏆')
};

export function getSafePosterUrl(posterUrl?: string | null, type?: EventType | string, title?: string): string {
  if (title && TITLE_POSTER_MAP[title]) {
    // If the provided posterUrl is a valid non-empty string, we can try it,
    // but the fallback map is always available for immediate or error fallback.
    if (posterUrl && posterUrl.startsWith('http')) {
      return posterUrl;
    }
    return TITLE_POSTER_MAP[title];
  }

  if (posterUrl && posterUrl.startsWith('http')) {
    return posterUrl;
  }

  if (type && CATEGORY_POSTER_MAP[type]) {
    return CATEGORY_POSTER_MAP[type];
  }

  return CATEGORY_POSTER_MAP[EventType.MOVIE];
}

export function getFallbackPosterForTitle(title?: string, type?: EventType | string): string {
  if (title && TITLE_POSTER_MAP[title]) {
    return TITLE_POSTER_MAP[title];
  }
  if (type && CATEGORY_POSTER_MAP[type]) {
    return CATEGORY_POSTER_MAP[type];
  }
  return CATEGORY_POSTER_MAP[EventType.MOVIE];
}
