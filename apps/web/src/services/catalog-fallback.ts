import {
  ShowDto,
  EventType,
  SeatCategory,
  ShowAvailabilityDto
} from '@ticket-booking/shared';
import { TITLE_PHOTO_MAP } from '../utils/poster-images';


export function getResilientSeedShows(): ShowDto[] {
  const now = Date.now();
  const ONE_HOUR = 60 * 60 * 1000;
  const ONE_DAY = 24 * ONE_HOUR;

  const rawSeedData = [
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
      title: 'T20 Premier Derby: Mumbai vs Bangalore',
      description: 'High-octane T20 cricket under blinding floodlights. Watch explosive sixes, toe-crushing yorkers, and fierce rivalry between two of the tournament\'s biggest star-studded franchises.',
      type: EventType.SPORTS,
      durationMin: 210,
      venueName: 'Narendra Modi Stadium Arena',
      venueCity: 'Ahmedabad',
      offsetDays: 22,
      prices: { premium: 2999, standard: 1499, economy: 499 },
      bookedCount: 160
    },
    {
      id: 'fallback-show-10',
      eventId: 'fallback-event-10',
      title: 'Cyberpunk 2099: Neo-Tokyo Anime Special',
      description: 'Special theatrical cut featuring jaw-dropping 4K animation, futuristic synth music, and intense high-speed motorcycle chases through neon-drenched futuristic megacities.',
      type: EventType.MOVIE,
      durationMin: 130,
      venueName: 'PVR Superplex CyberHub',
      venueCity: 'Delhi',
      offsetDays: 25,
      prices: { premium: 400, standard: 250, economy: 150 },
      bookedCount: 90
    },
    {
      id: 'fallback-show-11',
      eventId: 'fallback-event-11',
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
      id: 'fallback-show-12',
      eventId: 'fallback-event-12',
      title: 'Les Misérables: Royal West End Production',
      description: 'The timeless theatrical epic of passion and redemption with 40-piece live West End orchestral accompaniment.',
      type: EventType.THEATRE,
      durationMin: 175,
      venueName: 'Royal Amphitheatre',
      venueCity: 'Bengaluru',
      offsetDays: -15, // Past event
      prices: { premium: 2200, standard: 1300, economy: 650 },
      bookedCount: 200
    }
  ];

  return rawSeedData.map((item) => {
    const startTimeMs = now + item.offsetDays * ONE_DAY;
    const startTime = new Date(startTimeMs).toISOString();
    const endTime = new Date(startTimeMs + item.durationMin * 60 * 1000).toISOString();
    const posterUrl = TITLE_PHOTO_MAP[item.title] || `https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1000&q=85`;

    return {

      id: item.id,
      eventId: item.eventId,
      venueId: `venue-${item.venueName.toLowerCase().replace(/\s+/g, '-')}`,
      seatLayoutId: `layout-${item.id}`,
      startTime,
      endTime,
      holdTtlMinutes: 10,
      maxSeatsPerUser: 6,
      isCancelled: false,
      event: {
        id: item.eventId,
        organiserId: 'org-fallback-1',
        title: item.title,
        description: item.description,
        type: item.type,
        durationMin: item.durationMin,
        posterUrl,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      venue: {
        id: `venue-${item.venueName.toLowerCase().replace(/\s+/g, '-')}`,
        name: item.venueName,
        address: `Main Boulevard, ${item.venueCity}`,
        city: item.venueCity,
        totalRows: 10,
        totalCols: 20,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      categoryPricings: [
        {
          id: `price-p-${item.id}`,
          showId: item.id,
          category: SeatCategory.PREMIUM,
          price: item.prices.premium
        },
        {
          id: `price-s-${item.id}`,
          showId: item.id,
          category: SeatCategory.STANDARD,
          price: item.prices.standard
        },
        {
          id: `price-e-${item.id}`,
          showId: item.id,
          category: SeatCategory.ECONOMY,
          price: item.prices.economy
        }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  });
}

export function getResilientAvailabilityMap(shows: ShowDto[]): Record<string, ShowAvailabilityDto> {
  const map: Record<string, ShowAvailabilityDto> = {};

  shows.forEach((s) => {
    const isPast = new Date(s.startTime).getTime() < Date.now();
    let badge: ShowAvailabilityDto['badge'] = 'AVAILABLE';
    let badgeText = 'Available';
    let availableSeats = 45;
    let bookedSeats = 155;

    if (isPast) {
      badge = 'SOLD_OUT';
      badgeText = 'Concluded';
      availableSeats = 0;
      bookedSeats = 200;
    } else if (s.event?.title.includes('IMAX') || s.event?.title.includes('Neon') || s.event?.title.includes('Super League')) {
      badge = 'ALMOST_SOLD_OUT';
      badgeText = '⚡ Only 6 seats left!';
      availableSeats = 6;
      bookedSeats = 194;
    } else if (s.event?.title.includes('Coldplay') || s.event?.title.includes('Rahman')) {
      badge = 'FILLING_FAST';
      badgeText = '🔥 Filling Fast';
      availableSeats = 22;
      bookedSeats = 178;
    }

    const percentAvailable = Math.round((availableSeats / 200) * 100);

    map[s.id] = {
      showId: s.id,
      totalSeats: 200,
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
