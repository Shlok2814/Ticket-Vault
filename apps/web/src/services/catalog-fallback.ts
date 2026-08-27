import {
  ShowDto,
  EventType,
  SeatCategory,
  ShowAvailabilityDto
} from '@ticket-booking/shared';
import { TITLE_PHOTO_MAP } from '../utils/poster-images';
import { ensureEvergreenShows } from '../utils/evergreen-schedule';


export function getResilientSeedShows(): ShowDto[] {
  const now = Date.now();
  const ONE_DAY = 24 * 60 * 60 * 1000;

  const rawSeedData = [
    // --- LIVE & UPCOMING EXPERIENCES ---
    {
      id: 'fallback-show-1',
      eventId: 'fallback-event-1',
      title: 'Chronicles of Tomorrow: IMAX Premiere',
      description: 'Exclusive first screening of the sci-fi cinematic masterpiece in IMAX 4K Laser with uncompressed 12-channel audio. When an anomaly threatens spacetime, humanity must embark on a voyage across parallel dimensions.',
      type: EventType.MOVIE,
      durationMin: 165,
      venueName: 'PVR INOX Palladium IMAX',
      venueCity: 'Mumbai',
      offsetDays: 1.5,
      prices: { premium: 450, standard: 280, economy: 180 },
      bookedCount: 184
    },
    {
      id: 'fallback-show-2',
      eventId: 'fallback-event-2',
      title: 'Neon Odyssey World Tour',
      description: 'An electrifying live electronic and synthwave arena spectacle with immersive laser mapping, 360-degree LED monoliths, and spatial 3D audio. Experience the biggest EDM headline tour of the decade featuring top international DJs.',
      type: EventType.CONCERT,
      durationMin: 150,
      venueName: 'Grand Horizon Arena',
      venueCity: 'Mumbai',
      offsetDays: 3,
      prices: { premium: 1499, standard: 899, economy: 499 },
      bookedCount: 195
    },
    {
      id: 'fallback-show-3',
      eventId: 'fallback-event-3',
      title: 'Hans Zimmer Symphony: Cinematic Masters',
      description: 'A grand 70-piece live philharmonic orchestra playing iconic Academy Award-winning scores from Interstellar, Inception, Dune, The Dark Knight, and Gladiator with live choir accompaniment.',
      type: EventType.CONCERT,
      durationMin: 140,
      venueName: 'Royal Amphitheatre',
      venueCity: 'Bengaluru',
      offsetDays: 5,
      prices: { premium: 1999, standard: 1199, economy: 699 },
      bookedCount: 120
    },
    {
      id: 'fallback-show-4',
      eventId: 'fallback-event-4',
      title: 'The Phantom of the Opera: West End Musical',
      description: 'The world-renowned theatrical production arrives in Delhi with the original West End cast, breathtaking costumes, iconic grand chandelier drop, and unforgettable live operatic orchestration.',
      type: EventType.THEATRE,
      durationMin: 160,
      venueName: 'National Center of Arts',
      venueCity: 'Delhi',
      offsetDays: 7,
      prices: { premium: 1750, standard: 950, economy: 550 },
      bookedCount: 85
    },
    {
      id: 'fallback-show-5',
      eventId: 'fallback-event-5',
      title: 'Super League Derby: Championship Finals',
      description: 'The ultimate rivalry match under the stadium lights. Feel the thunderous crowd roar as the top teams clash in a high-stakes football title showdown with live pyrotechnics and halftime entertainment.',
      type: EventType.SPORTS,
      durationMin: 120,
      venueName: 'Royal Amphitheatre',
      venueCity: 'Bengaluru',
      offsetDays: 9,
      prices: { premium: 1250, standard: 750, economy: 350 },
      bookedCount: 192
    },
    {
      id: 'fallback-show-6',
      eventId: 'fallback-event-6',
      title: 'A.R. Rahman: Harmony Live India Tour',
      description: 'The maestro returns for an unforgettable evening of timeless melodies, Sufi anthems, and cinematic symphonies accompanied by international vocalists and a 50-piece global choir orchestra.',
      type: EventType.CONCERT,
      durationMin: 180,
      venueName: 'Sathyam Cinemas Grand',
      venueCity: 'Chennai',
      offsetDays: 12,
      prices: { premium: 2499, standard: 1499, economy: 799 },
      bookedCount: 175
    },
    {
      id: 'fallback-show-7',
      eventId: 'fallback-event-7',
      title: 'Dune: Part Three — The Prophecy (70mm IMAX)',
      description: 'The epic climax of the sci-fi saga projected in native 70mm IMAX format with uncompressed sound. Follow Paul Atreides as universal powers collide in a war for the fate of the cosmos.',
      type: EventType.MOVIE,
      durationMin: 175,
      venueName: 'Prasad IMAX Experience',
      venueCity: 'Hyderabad',
      offsetDays: 15,
      prices: { premium: 550, standard: 350, economy: 220 },
      bookedCount: 200
    },
    {
      id: 'fallback-show-8',
      eventId: 'fallback-event-8',
      title: 'Coldplay: Music of the Spheres Tour',
      description: 'A mind-bending stadium spectacle illuminated by kinetic LED wristbands, biodegradable confetti, and laser fireworks. Sing along to Yellow, Fix You, Viva La Vida, and Higher Power under the night sky.',
      type: EventType.CONCERT,
      durationMin: 150,
      venueName: 'Narendra Modi Stadium Arena',
      venueCity: 'Ahmedabad',
      offsetDays: 18,
      prices: { premium: 3500, standard: 1999, economy: 999 },
      bookedCount: 198
    },
    {
      id: 'fallback-show-9',
      eventId: 'fallback-event-9',
      title: 'The Lion King: Broadway Musical',
      description: 'Experience the magic of Disney with awe-inspiring puppetry, vibrant African rhythms, and Elton John\'s beloved soundtrack live on stage in an extraordinary theatrical journey.',
      type: EventType.THEATRE,
      durationMin: 150,
      venueName: 'Science City Auditorium',
      venueCity: 'Kolkata',
      offsetDays: 21,
      prices: { premium: 2100, standard: 1200, economy: 600 },
      bookedCount: 140
    },
    {
      id: 'fallback-show-10',
      eventId: 'fallback-event-10',
      title: 'T20 Premier Derby: Mumbai vs Bangalore',
      description: 'High-octane T20 cricket under blinding floodlights. Watch explosive sixes, toe-crushing yorkers, and fierce rivalry between two of the tournament\'s biggest star-studded franchises.',
      type: EventType.SPORTS,
      durationMin: 210,
      venueName: 'Narendra Modi Stadium Arena',
      venueCity: 'Ahmedabad',
      offsetDays: 24,
      prices: { premium: 2999, standard: 1499, economy: 499 },
      bookedCount: 160
    },
    {
      id: 'fallback-show-11',
      eventId: 'fallback-event-11',
      title: 'Cyberpunk 2099: Neo-Tokyo Anime Special',
      description: 'Special theatrical cut featuring jaw-dropping 4K animation, futuristic synth music, and intense high-speed motorcycle chases through neon-drenched futuristic megacities.',
      type: EventType.MOVIE,
      durationMin: 130,
      venueName: 'PVR Superplex CyberHub',
      venueCity: 'Delhi',
      offsetDays: 27,
      prices: { premium: 400, standard: 250, economy: 150 },
      bookedCount: 90
    },
    {
      id: 'fallback-show-12',
      eventId: 'fallback-event-12',
      title: 'Stand-Up All-Stars: Live Arena Gala',
      description: 'The biggest stand-up comedy arena showcase of the year featuring 6 headline comedians performing unhinged, uncensored sets back-to-back in an electric packed arena.',
      type: EventType.CONCERT,
      durationMin: 135,
      venueName: 'Grand Horizon Arena',
      venueCity: 'Mumbai',
      offsetDays: 30,
      prices: { premium: 1600, standard: 900, economy: 450 },
      bookedCount: 110
    },

    // --- PAST CONCLUDED EXPERIENCES (ARCHIVE) ---
    {
      id: 'fallback-show-13',
      eventId: 'fallback-event-13',
      title: 'ICC Men\'s Cricket World Cup Final',
      description: 'The historic cricket championship final watched by 130,000 roaring spectators live under the blinding stadium floodlights.',
      type: EventType.SPORTS,
      durationMin: 480,
      venueName: 'Narendra Modi Stadium Arena',
      venueCity: 'Ahmedabad',
      offsetDays: -45, // Past event
      prices: { premium: 4999, standard: 2499, economy: 1199 },
      bookedCount: 200
    },
    {
      id: 'fallback-show-14',
      eventId: 'fallback-event-14',
      title: 'Les Misérables: Royal West End Production',
      description: 'The timeless theatrical epic of passion and redemption with 40-piece live West End orchestral accompaniment.',
      type: EventType.THEATRE,
      durationMin: 175,
      venueName: 'Royal Amphitheatre',
      venueCity: 'Bengaluru',
      offsetDays: -18, // Past event
      prices: { premium: 2200, standard: 1300, economy: 650 },
      bookedCount: 200
    },
    {
      id: 'fallback-show-15',
      eventId: 'fallback-event-15',
      title: 'Taylor Swift: The Eras Tour Experience',
      description: 'The record-breaking stadium phenomenon celebrating 17 years of music across 10 iconic musical eras in a dazzling 3-hour stadium concert.',
      type: EventType.CONCERT,
      durationMin: 195,
      venueName: 'Grand Horizon Arena',
      venueCity: 'Mumbai',
      offsetDays: -30, // Past event
      prices: { premium: 4500, standard: 2500, economy: 1200 },
      bookedCount: 200
    },
    {
      id: 'fallback-show-16',
      eventId: 'fallback-event-16',
      title: 'Oppenheimer: The 70mm IMAX World Premiere',
      description: 'Christopher Nolan\'s breathtaking historical biographical thriller projected on true 70mm IMAX film stock.',
      type: EventType.MOVIE,
      durationMin: 180,
      venueName: 'Prasad IMAX Experience',
      venueCity: 'Hyderabad',
      offsetDays: -60, // Past event
      prices: { premium: 500, standard: 300, economy: 200 },
      bookedCount: 200
    },
    {
      id: 'fallback-show-17',
      eventId: 'fallback-event-17',
      title: 'Hamilton: The Broadway Experience',
      description: 'Lin-Manuel Miranda\'s Pulitzer Prize-winning hip-hop Broadway revolution recounting the life of Alexander Hamilton.',
      type: EventType.THEATRE,
      durationMin: 165,
      venueName: 'National Center of Arts',
      venueCity: 'Delhi',
      offsetDays: -75, // Past event
      prices: { premium: 2500, standard: 1500, economy: 750 },
      bookedCount: 200
    },
    {
      id: 'fallback-show-18',
      eventId: 'fallback-event-18',
      title: 'Interstellar: 10th Anniversary IMAX 70mm',
      description: 'A special 10-year anniversary re-release of the cosmic masterpiece in 70mm IMAX format with Hans Zimmer\'s iconic organ soundtrack.',
      type: EventType.MOVIE,
      durationMin: 169,
      venueName: 'PVR INOX Palladium IMAX',
      venueCity: 'Mumbai',
      offsetDays: -90, // Past event
      prices: { premium: 480, standard: 300, economy: 190 },
      bookedCount: 200
    }
  ];

  const mappedShows = rawSeedData.map((item) => {
    const startTimeMs = now + item.offsetDays * ONE_DAY;

    const startTime = new Date(startTimeMs).toISOString();
    const endTime = new Date(startTimeMs + item.durationMin * 60 * 1000).toISOString();
    const posterUrl = TITLE_PHOTO_MAP[item.title] || `https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1000&q=85`;

    return {
      id: item.id,
      eventId: item.eventId,
      venueId: `venue-${item.venueName.toLowerCase().replace(/\s+/g, '-')}`,
      seatLayoutId: `layout-${item.venueName.toLowerCase().replace(/\s+/g, '-')}`,
      startTime,
      endTime,
      holdTtlMinutes: 10,
      maxSeatsPerUser: 8,
      isCancelled: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      event: {
        id: item.eventId,
        organiserId: 'org-system',
        title: item.title,
        description: item.description,
        type: item.type,
        durationMin: item.durationMin,
        posterUrl,
        showsCount: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      venue: {
        id: `venue-${item.venueName.toLowerCase().replace(/\s+/g, '-')}`,
        name: item.venueName,
        address: `${item.venueCity} City Center`,
        city: item.venueCity,
        latitude: item.venueCity === 'Mumbai' ? 19.0760 : item.venueCity === 'Bengaluru' ? 12.9716 : item.venueCity === 'Delhi' ? 28.6139 : item.venueCity === 'Chennai' ? 13.0827 : item.venueCity === 'Hyderabad' ? 17.3850 : 23.0225,
        longitude: item.venueCity === 'Mumbai' ? 72.8777 : item.venueCity === 'Bengaluru' ? 77.5946 : item.venueCity === 'Delhi' ? 77.2090 : item.venueCity === 'Chennai' ? 80.2707 : item.venueCity === 'Hyderabad' ? 78.4867 : 72.5714,
        totalRows: 10,
        totalCols: 20,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      categoryPricings: [
        {
          id: `price-${item.id}-prem`,
          showId: item.id,
          category: SeatCategory.PREMIUM,
          price: item.prices.premium
        },
        {
          id: `price-${item.id}-std`,
          showId: item.id,
          category: SeatCategory.STANDARD,
          price: item.prices.standard
        },
        {
          id: `price-${item.id}-eco`,
          showId: item.id,
          category: SeatCategory.ECONOMY,
          price: item.prices.economy
        }
      ]
    };
  });

  return ensureEvergreenShows(mappedShows);
}


export function getResilientAvailabilityMap(showsList?: ShowDto[]): Record<string, ShowAvailabilityDto> {
  const map: Record<string, ShowAvailabilityDto> = {};
  const shows = showsList && showsList.length > 0 ? showsList : getResilientSeedShows();

  shows.forEach((show, idx) => {
    const isPast = new Date(show.startTime).getTime() < Date.now();
    const totalSeats = 200;
    const bookedSeats = isPast ? 200 : Math.min(198, 70 + (idx * 23) % 125);
    const availableSeats = Math.max(0, totalSeats - bookedSeats);
    const percentAvailable = isPast ? 0 : Math.round((availableSeats / totalSeats) * 100);

    let badge: 'AVAILABLE' | 'FILLING_FAST' | 'ALMOST_SOLD_OUT' | 'SOLD_OUT' = 'AVAILABLE';
    let badgeText = '⚡ SELLING FAST';
    if (isPast || availableSeats === 0) {
      badge = 'SOLD_OUT';
      badgeText = isPast ? '📼 CONCLUDED' : '🔥 SOLD OUT (WAITLIST OPEN)';
    } else if (availableSeats <= 15) {
      badge = 'ALMOST_SOLD_OUT';
      badgeText = `⚠️ ONLY ${availableSeats} SEATS LEFT`;
    } else if (percentAvailable < 40) {
      badge = 'FILLING_FAST';
      badgeText = '⚡ FILLING FAST';
    }

    map[show.id] = {
      showId: show.id,
      totalSeats,
      availableSeats,
      heldSeats: 0,
      bookedSeats,
      percentAvailable,
      badge,
      badgeText
    };
  });

  return map;
}
