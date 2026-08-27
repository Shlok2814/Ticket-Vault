import { EventType } from '@ticket-booking/shared';

// High-definition photography posters for every single event
export const TITLE_PHOTO_MAP: Record<string, string> = {
  'Chronicles of Tomorrow: IMAX Premiere':
    'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1000&q=85',
  'Neon Odyssey World Tour':
    'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1000&q=85',
  'Hans Zimmer Symphony: Cinematic Masters':
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=85',
  'The Phantom of the Opera: West End Musical':
    'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1000&q=85',
  'Super League Derby: Championship Finals':
    'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1000&q=85',
  'A.R. Rahman: Harmony Live India Tour':
    'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=85',
  'Dune: Part Three — The Prophecy (70mm IMAX)':
    'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1000&q=85',
  'Coldplay: Music of the Spheres Tour':
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=85',
  'The Lion King: Broadway Musical':
    'https://images.unsplash.com/photo-1469488865564-c2de10f69f96?auto=format&fit=crop&w=1000&q=85',
  'T20 Premier Derby: Mumbai vs Bangalore':
    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1000&q=85',
  'Cyberpunk 2099: Neo-Tokyo Anime Special':
    'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1000&q=85',
  'Stand-Up All-Stars: Live Arena Gala':
    'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1000&q=85',
  "ICC Men's Cricket World Cup Final":
    'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=1000&q=85',
  'Les Misérables: Royal West End Production':
    'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1000&q=85',
  'Interstellar: 10th Anniversary IMAX 70mm':
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1000&q=85',
  'Hamilton: The Broadway Experience':
    'https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?auto=format&fit=crop&w=1000&q=85',
  'Taylor Swift: The Eras Tour Experience':
    'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1000&q=85',
  'Dua Lipa: Radical Optimism Tour':
    'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1000&q=85',
  'Ed Sheeran: Mathematics (+ - = ÷ x) Stadium Tour':
    'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1000&q=85',
  'Oppenheimer: The 70mm IMAX World Premiere':
    'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1000&q=85'
};

export const CATEGORY_PHOTO_MAP: Record<string, string> = {
  [EventType.MOVIE]: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1000&q=85',
  [EventType.CONCERT]: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1000&q=85',
  [EventType.THEATRE]: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1000&q=85',
  [EventType.SPORTS]: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1000&q=85'
};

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
  <circle cx="300" cy="340" r="130" fill="rgba(0,0,0,0.4)" stroke="rgba(255,255,255,0.2)" stroke-width="2" />
  <text x="300" y="375" font-family="system-ui, -apple-system, sans-serif" font-size="90" text-anchor="middle" fill="#FFFFFF">${iconEmoji}</text>
  <rect x="210" y="90" width="180" height="38" rx="19" fill="rgba(0,0,0,0.6)" stroke="rgba(255,255,255,0.3)" stroke-width="1.5" />
  <text x="300" y="115" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="bold" letter-spacing="2" text-anchor="middle" fill="#FFFFFF">${category.toUpperCase()}</text>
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

export const TITLE_VECTOR_MAP: Record<string, string> = {
  'Chronicles of Tomorrow: IMAX Premiere': generateSvgPoster('Chronicles of Tomorrow', 'IMAX Premiere', '#2563EB', '#0F172A', '🎬'),
  'Neon Odyssey World Tour': generateSvgPoster('Neon Odyssey World Tour', 'Live Concert', '#9333EA', '#3B0764', '⚡'),
  'Hans Zimmer Symphony: Cinematic Masters': generateSvgPoster('Hans Zimmer Symphony', 'Grand Orchestra', '#D97706', '#451A03', '🎻'),
  'The Phantom of the Opera: West End Musical': generateSvgPoster('The Phantom of the Opera', 'West End Musical', '#DC2626', '#450A0A', '🎭'),
  'Super League Derby: Championship Finals': generateSvgPoster('Super League Derby', 'Championship Finals', '#059669', '#064E3B', '⚽'),
  'A.R. Rahman: Harmony Live India Tour': generateSvgPoster('A.R. Rahman: Harmony Live', 'India Tour 2026', '#EA580C', '#431407', '🎵'),
  'Dune: Part Three — The Prophecy (70mm IMAX)': generateSvgPoster('Dune: Part Three', '70mm IMAX', '#B45309', '#291804', '🏜️'),
  'Coldplay: Music of the Spheres Tour': generateSvgPoster('Coldplay: Music of the Spheres', 'Stadium Tour', '#06B6D4', '#083344', '🌈'),
  'The Lion King: Broadway Musical': generateSvgPoster('The Lion King', 'Broadway Musical', '#F59E0B', '#78350F', '🦁'),
  'T20 Premier Derby: Mumbai vs Bangalore': generateSvgPoster('T20 Premier Derby', 'Mumbai vs Bangalore', '#2563EB', '#1E1B4B', '🏏'),
  'Cyberpunk 2099: Neo-Tokyo Anime Special': generateSvgPoster('Cyberpunk 2099', 'Anime Special Premiere', '#EC4899', '#500724', '🏙️'),
  'Stand-Up All-Stars: Live Arena Gala': generateSvgPoster('Stand-Up All-Stars', 'Live Arena Gala', '#EAB308', '#422006', '🎙️'),
  "ICC Men's Cricket World Cup Final": generateSvgPoster("ICC Men's World Cup Final", 'Championship Match', '#0284C7', '#0C4A6E', '🏆'),
  'Les Misérables: Royal West End Production': generateSvgPoster('Les Misérables', 'Royal West End', '#B91C1C', '#450A0A', '🇫🇷')
};

export function getSafePosterUrl(posterUrl?: string | null, type?: EventType | string, title?: string): string {
  if (title && TITLE_PHOTO_MAP[title]) {
    return TITLE_PHOTO_MAP[title];
  }

  if (posterUrl && (posterUrl.startsWith('http') || posterUrl.startsWith('data:image'))) {
    return posterUrl;
  }

  if (type && CATEGORY_PHOTO_MAP[type]) {
    return CATEGORY_PHOTO_MAP[type];
  }

  return CATEGORY_PHOTO_MAP[EventType.MOVIE];
}

export function getFallbackPosterForTitle(title?: string, type?: EventType | string): string {
  if (title && TITLE_VECTOR_MAP[title]) {
    return TITLE_VECTOR_MAP[title];
  }
  if (type && CATEGORY_PHOTO_MAP[type]) {
    return CATEGORY_PHOTO_MAP[type];
  }
  return CATEGORY_PHOTO_MAP[EventType.MOVIE];
}
