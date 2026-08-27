import { PrismaClient, UserRole, EventType, SeatCategory, SeatState, DiscountType } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('[Seed] Cleaning up previous database records...');
  await prisma.review.deleteMany();
  await prisma.promoCode.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.bookingSeat.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.showSeatStatus.deleteMany();
  await prisma.waitlistOffer.deleteMany();
  await prisma.waitlist.deleteMany();
  await prisma.showCategoryPricing.deleteMany();
  await prisma.show.deleteMany();
  await prisma.event.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.seatLayout.deleteMany();
  await prisma.venue.deleteMany();
  await prisma.user.deleteMany();
  console.log('[Seed] Cleanup complete. Creating users and promo codes...');

  const adminPasswordHash = await argon2.hash('Admin@123456');
  const simpleAdminPasswordHash = await argon2.hash('admin123');
  const organiserPasswordHash = await argon2.hash('Organiser@123456');
  const customerPasswordHash = await argon2.hash('Customer@123456');

  await prisma.user.create({
    data: {
      email: 'admin@admin.com',
      passwordHash: simpleAdminPasswordHash,
      name: 'Administrator',
      role: UserRole.ADMIN,
      referralCode: 'ADMIN100',
      walletBalance: 500.0
    }
  });

  await prisma.user.create({
    data: {
      email: 'admin@ticketvault.com',
      passwordHash: adminPasswordHash,
      name: 'System Admin',
      role: UserRole.ADMIN,
      referralCode: 'VAULT100',
      walletBalance: 250.0
    }
  });

  const organiser = await prisma.user.create({
    data: {
      email: 'organiser@ticketvault.com',
      passwordHash: organiserPasswordHash,
      name: 'Apex Live Entertainment',
      role: UserRole.ORGANISER,
      referralCode: 'APEX100',
      walletBalance: 1000.0
    }
  });

  const customer = await prisma.user.create({
    data: {
      email: 'customer@ticketvault.com',
      passwordHash: customerPasswordHash,
      name: 'Jane Doe',
      role: UserRole.CUSTOMER,
      referralCode: 'JANE100',
      walletBalance: 150.0
    }
  });

  const now = new Date();
  const nextMonth = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000);

  await prisma.promoCode.createMany({
    data: [
      {
        code: 'FIRST50',
        discountType: DiscountType.PERCENTAGE,
        discountValue: 50.0,
        minOrderValue: 200.0,
        maxDiscount: 200.0,
        usageLimit: 500,
        expiresAt: nextMonth,
        isActive: true
      },
      {
        code: 'BOOKNOW100',
        discountType: DiscountType.FLAT,
        discountValue: 100.0,
        minOrderValue: 400.0,
        maxDiscount: 100.0,
        usageLimit: 250,
        expiresAt: nextMonth,
        isActive: true
      },
      {
        code: 'FESTIVE20',
        discountType: DiscountType.PERCENTAGE,
        discountValue: 20.0,
        minOrderValue: 0.0,
        maxDiscount: 500.0,
        usageLimit: 1000,
        expiresAt: nextMonth,
        isActive: true
      }
    ]
  });

  const venuesData = [
    { name: 'Grand Horizon Arena', address: 'Bandra Kurla Complex', city: 'Mumbai', latitude: 19.0600, longitude: 72.8656 },
    { name: 'PVR INOX Palladium IMAX', address: 'High Street Phoenix, Lower Parel', city: 'Mumbai', latitude: 18.9930, longitude: 72.8258 },
    { name: 'National Center of Arts', address: 'Connaught Place', city: 'Delhi NCR', latitude: 28.6315, longitude: 77.2167 },
    { name: 'PVR Superplex CyberHub', address: 'DLF Cyber City', city: 'Delhi NCR', latitude: 28.4950, longitude: 77.0895 },
    { name: 'Royal Amphitheatre', address: 'Indiranagar Main Road', city: 'Bengaluru', latitude: 12.9784, longitude: 77.6408 },
    { name: 'Prasad IMAX Experience', address: 'NTR Gardens, Necklace Road', city: 'Hyderabad', latitude: 17.4125, longitude: 78.4682 },
    { name: 'Bal Gandharva Rang Mandir', address: 'JM Road, Shivajinagar', city: 'Pune', latitude: 18.5262, longitude: 73.8478 },
    { name: 'Sathyam Cinemas Grand', address: 'Thiru Vi Ka Road, Royapettah', city: 'Chennai', latitude: 13.0569, longitude: 80.2588 },
    { name: 'Science City Auditorium', address: 'JBS Haldane Avenue', city: 'Kolkata', latitude: 22.5394, longitude: 88.3962 },
    { name: 'Narendra Modi Stadium Arena', address: 'Motera', city: 'Ahmedabad', latitude: 23.0917, longitude: 72.5975 }
  ];

  const createdVenues: Record<string, { id: string; name: string; city: string }> = {};

  for (const v of venuesData) {
    const venue = await prisma.venue.create({
      data: {
        name: v.name,
        address: v.address,
        city: v.city,
        latitude: v.latitude,
        longitude: v.longitude,
        totalRows: 10,
        totalCols: 20
      }
    });
    createdVenues[v.name] = venue;
  }

  const createLayoutForVenue = async (venueId: string, name: string) => {
    const layout = await prisma.seatLayout.create({
      data: {
        venueId,
        name,
        totalCapacity: 200
      }
    });

    const rowLabels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    const seatData = [];

    for (let r = 0; r < rowLabels.length; r++) {
      const rowLabel = rowLabels[r];
      const gridRow = r + 1;

      let category: SeatCategory = SeatCategory.STANDARD;
      if (r < 2) {
        category = SeatCategory.PREMIUM;
      } else if (r >= 7) {
        category = SeatCategory.ECONOMY;
      }

      for (let c = 1; c <= 20; c++) {
        const gridCol = c;
        const coordX = (c - 1) * 36 + 20;
        const coordY = r * 42 + 40;
        const isAccessible = (r === 0 || r === 9) && (c === 1 || c === 20);

        seatData.push({
          seatLayoutId: layout.id,
          rowLabel,
          seatNumber: c,
          gridRow,
          gridCol,
          coordX,
          coordY,
          category,
          isAccessible
        });
      }
    }

    await prisma.seat.createMany({ data: seatData });
    const seats = await prisma.seat.findMany({ where: { seatLayoutId: layout.id } });
    return { layout, seats };
  };

  const venueLayouts: Record<string, { layout: { id: string }; seats: { id: string }[] }> = {};
  for (const vName of Object.keys(createdVenues)) {
    venueLayouts[vName] = await createLayoutForVenue(createdVenues[vName].id, `${vName} Main 200-Seat`);
  }

  const eventsData = [
    {
      title: 'Neon Odyssey World Tour',
      description: 'An electrifying live electronic and synthwave arena spectacle with immersive laser mapping, 360-degree LED monoliths, and spatial 3D audio. Experience the biggest EDM headline tour of the decade featuring top international DJs.',
      type: EventType.CONCERT,
      durationMin: 150,
      posterUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&auto=format&fit=crop&q=80',
      venueName: 'Grand Horizon Arena',
      prices: { premium: 1499, standard: 899, economy: 499 },
      timeOffsetsHours: [6, 24, 72, 168, 360, 720, 1440, 2880, 4320],
      fillPatterns: ['open', 'almost_full', 'full', 'half', 'open', 'almost_full', 'open', 'open', 'open']
    },
    {
      title: 'Chronicles of Tomorrow: IMAX Premiere',
      description: 'Exclusive first screening of the sci-fi cinematic masterpiece in IMAX 4K Laser with uncompressed 12-channel audio. When an anomaly threatens spacetime, humanity must embark on a voyage across parallel dimensions.',
      type: EventType.MOVIE,
      durationMin: 165,
      posterUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
      venueName: 'PVR INOX Palladium IMAX',
      prices: { premium: 450, standard: 280, economy: 180 },
      timeOffsetsHours: [4, 18, 48, 96, 192, 384, 768, 1536, 3072],
      fillPatterns: ['almost_full', 'full', 'half', 'open', 'open', 'half', 'almost_full', 'open', 'open']
    },
    {
      title: 'Hans Zimmer Symphony: Cinematic Masters',
      description: 'A grand 70-piece live philharmonic orchestra playing iconic Academy Award-winning scores from Interstellar, Inception, Dune, The Dark Knight, and Gladiator with live choir accompaniment.',
      type: EventType.CONCERT,
      durationMin: 140,
      posterUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80',
      venueName: 'Royal Amphitheatre',
      prices: { premium: 1999, standard: 1199, economy: 699 },
      timeOffsetsHours: [8, 32, 80, 200, 480, 960, 1920, 3840],
      fillPatterns: ['half', 'almost_full', 'open', 'open', 'almost_full', 'open', 'half', 'open']
    },
    {
      title: 'The Phantom of the Opera: West End Musical',
      description: 'The world-renowned theatrical production arrives in Delhi with the original West End cast, breathtaking costumes, iconic grand chandelier drop, and unforgettable live operatic orchestration.',
      type: EventType.THEATRE,
      durationMin: 160,
      posterUrl: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800&auto=format&fit=crop&q=80',
      venueName: 'National Center of Arts',
      prices: { premium: 1750, standard: 950, economy: 550 },
      timeOffsetsHours: [10, 34, 90, 210, 500, 1000, 2000, 4000],
      fillPatterns: ['open', 'half', 'almost_full', 'open', 'open', 'half', 'open', 'open']
    },
    {
      title: 'Super League Derby: Championship Finals',
      description: 'The ultimate rivalry match under the stadium lights. Feel the thunderous crowd roar as the top teams clash in a high-stakes football title showdown with live pyrotechnics and halftime entertainment.',
      type: EventType.SPORTS,
      durationMin: 120,
      posterUrl: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80',
      venueName: 'Royal Amphitheatre',
      prices: { premium: 1250, standard: 750, economy: 350 },
      timeOffsetsHours: [12, 48, 120, 280, 600, 1200, 2400],
      fillPatterns: ['almost_full', 'half', 'open', 'almost_full', 'open', 'half', 'open']
    },
    {
      title: 'A.R. Rahman: Harmony Live India Tour',
      description: 'The maestro returns for an unforgettable evening of timeless melodies, Sufi anthems, and cinematic symphonies accompanied by international vocalists and a 50-piece global choir orchestra.',
      type: EventType.CONCERT,
      durationMin: 180,
      posterUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=800&auto=format&fit=crop&q=80',
      venueName: 'Sathyam Cinemas Grand',
      prices: { premium: 2499, standard: 1499, economy: 799 },
      timeOffsetsHours: [14, 60, 150, 300, 650, 1300, 2600],
      fillPatterns: ['half', 'full', 'almost_full', 'open', 'open', 'half', 'open']
    },
    {
      title: 'Dune: Part Three — The Prophecy (70mm IMAX)',
      description: 'The epic climax of the sci-fi saga projected in native 70mm IMAX format with uncompressed sound. Follow Paul Atreides as universal powers collide in a war for the fate of the cosmos.',
      type: EventType.MOVIE,
      durationMin: 175,
      posterUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&auto=format&fit=crop&q=80',
      venueName: 'Prasad IMAX Experience',
      prices: { premium: 550, standard: 350, economy: 220 },
      timeOffsetsHours: [5, 28, 64, 140, 320, 700, 1500, 3000],
      fillPatterns: ['full', 'almost_full', 'half', 'open', 'open', 'almost_full', 'open', 'open']
    },
    {
      title: 'Coldplay: Music of the Spheres Tour',
      description: 'A mind-bending stadium spectacle illuminated by kinetic LED wristbands, biodegradable confetti, and laser fireworks. Sing along to Yellow, Fix You, Viva La Vida, and Higher Power under the night sky.',
      type: EventType.CONCERT,
      durationMin: 150,
      posterUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=800&auto=format&fit=crop&q=80',
      venueName: 'Narendra Modi Stadium Arena',
      prices: { premium: 3500, standard: 1999, economy: 999 },
      timeOffsetsHours: [16, 72, 180, 360, 750, 1500, 3000],
      fillPatterns: ['almost_full', 'full', 'half', 'open', 'almost_full', 'open', 'open']
    },
    {
      title: 'The Lion King: Broadway Musical',
      description: 'Experience the magic of Disney with awe-inspiring puppetry, vibrant African rhythms, and Elton John\'s beloved soundtrack live on stage in an extraordinary theatrical journey.',
      type: EventType.THEATRE,
      durationMin: 150,
      posterUrl: 'https://images.unsplash.com/photo-1469488865564-c2de10f69f96?w=800&auto=format&fit=crop&q=80',
      venueName: 'Science City Auditorium',
      prices: { premium: 2100, standard: 1200, economy: 600 },
      timeOffsetsHours: [11, 40, 100, 230, 520, 1100, 2200],
      fillPatterns: ['open', 'almost_full', 'half', 'open', 'almost_full', 'open', 'open']
    },
    {
      title: 'T20 Premier Derby: Mumbai vs Bangalore',
      description: 'High-octane T20 cricket under blinding floodlights. Watch explosive sixes, toe-crushing yorkers, and fierce rivalry between two of the tournament\'s biggest star-studded franchises.',
      type: EventType.SPORTS,
      durationMin: 210,
      posterUrl: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80',
      venueName: 'Narendra Modi Stadium Arena',
      prices: { premium: 2999, standard: 1499, economy: 499 },
      timeOffsetsHours: [20, 90, 200, 420, 850, 1700, 3400],
      fillPatterns: ['half', 'almost_full', 'open', 'almost_full', 'open', 'half', 'open']
    },
    {
      title: 'Cyberpunk 2099: Neo-Tokyo Anime Special',
      description: 'Special theatrical cut featuring jaw-dropping 4K animation, futuristic synth music, and intense high-speed motorcycle chases through neon-drenched futuristic megacities.',
      type: EventType.MOVIE,
      durationMin: 130,
      posterUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80',
      venueName: 'PVR Superplex CyberHub',
      prices: { premium: 400, standard: 250, economy: 150 },
      timeOffsetsHours: [7, 30, 82, 180, 390, 800, 1600],
      fillPatterns: ['open', 'half', 'open', 'open', 'almost_full', 'open', 'open']
    },
    {
      title: 'Stand-Up All-Stars: Live Arena Gala',
      description: 'India\'s top comedic superstars gather for a non-stop 2-hour extravaganza of sharp observational humour, hilarious storytelling, and improvised crowd interactions.',
      type: EventType.THEATRE,
      durationMin: 120,
      posterUrl: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=800&auto=format&fit=crop&q=80',
      venueName: 'Bal Gandharva Rang Mandir',
      prices: { premium: 999, standard: 599, economy: 299 },
      timeOffsetsHours: [15, 45, 110, 240, 510, 1050, 2100],
      fillPatterns: ['open', 'half', 'almost_full', 'open', 'almost_full', 'open', 'open']
    },
    {
      title: 'Taylor Swift: The Eras Tour Concert Film',
      description: 'Relive the historic sold-out stadium phenomenon with crystal-clear IMAX sound and monumental sing-along performances.',
      type: EventType.CONCERT,
      durationMin: 180,
      posterUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80',
      venueName: 'Grand Horizon Arena',
      prices: { premium: 2500, standard: 1500, economy: 800 },
      timeOffsetsHours: [-720, -700],
      fillPatterns: ['full', 'full']
    },
    {
      title: 'Oppenheimer: The 70mm IMAX World Premiere',
      description: 'Historical cinematic world premiere captured on uncropped 15-perf 70mm IMAX film with monumental analog sound mastering.',
      type: EventType.MOVIE,
      durationMin: 180,
      posterUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
      venueName: 'Prasad IMAX Experience',
      prices: { premium: 650, standard: 400, economy: 250 },
      timeOffsetsHours: [-500, -480],
      fillPatterns: ['full', 'full']
    },
    {
      title: 'ICC Men\'s Cricket World Cup Final',
      description: 'The historic cricket championship final watched by 130,000 roaring spectators live under the blinding stadium floodlights.',
      type: EventType.SPORTS,
      durationMin: 480,
      posterUrl: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80',
      venueName: 'Narendra Modi Stadium Arena',
      prices: { premium: 4999, standard: 2499, economy: 1199 },
      timeOffsetsHours: [-1400, -1390],
      fillPatterns: ['full', 'full']
    },
    {
      title: 'Les Misérables: Royal West End Production',
      description: 'The timeless theatrical epic of passion and redemption with 40-piece live West End orchestral accompaniment.',
      type: EventType.THEATRE,
      durationMin: 175,
      posterUrl: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800&auto=format&fit=crop&q=80',
      venueName: 'Royal Amphitheatre',
      prices: { premium: 2200, standard: 1300, economy: 650 },
      timeOffsetsHours: [-360, -340],
      fillPatterns: ['full', 'full']
    }
  ];

  const baseTime = new Date();
  baseTime.setMinutes(0, 0, 0);

  let eventIdx = 0;
  for (const item of eventsData) {
    eventIdx++;
    const createdEvent = await prisma.event.create({
      data: {
        organiserId: organiser.id,
        title: item.title,
        description: item.description,
        type: item.type,
        durationMin: item.durationMin,
        posterUrl: item.posterUrl
      }
    });

    await prisma.review.createMany({
      data: [
        {
          userId: customer.id,
          eventId: createdEvent.id,
          rating: 5,
          comment: 'Spectacular production quality! Sound design and visual effects were out of this world.'
        },
        {
          userId: customer.id,
          eventId: createdEvent.id,
          rating: 5,
          comment: 'The real-time seat reservation made booking tickets for our entire group a breeze.'
        }
      ]
    });

    await prisma.wishlist.create({
      data: {
        userId: customer.id,
        eventId: createdEvent.id
      }
    });

    const venueObj = createdVenues[item.venueName];
    const layoutObj = venueLayouts[item.venueName];

    for (let i = 0; i < item.timeOffsetsHours.length; i++) {
      const offsetHours = item.timeOffsetsHours[i];
      const pattern = item.fillPatterns[i] || 'open';
      const startTime = new Date(baseTime.getTime() + offsetHours * 60 * 60 * 1000 + 4 * 60 * 60 * 1000);
      const endTime = new Date(startTime.getTime() + item.durationMin * 60 * 1000);

      const createdShow = await prisma.show.create({
        data: {
          eventId: createdEvent.id,
          venueId: venueObj.id,
          seatLayoutId: layoutObj.layout.id,
          startTime,
          endTime,
          holdTtlMinutes: 10,
          maxSeatsPerUser: 6
        }
      });

      await prisma.showCategoryPricing.createMany({
        data: [
          { showId: createdShow.id, category: SeatCategory.PREMIUM, price: item.prices.premium },
          { showId: createdShow.id, category: SeatCategory.STANDARD, price: item.prices.standard },
          { showId: createdShow.id, category: SeatCategory.ECONOMY, price: item.prices.economy }
        ]
      });

      let bookedCount = 0;
      if (pattern === 'full') {
        bookedCount = 200;
      } else if (pattern === 'almost_full') {
        bookedCount = 185 + ((eventIdx + i * 3) % 9);
      } else if (pattern === 'half') {
        bookedCount = 135 + ((eventIdx + i * 5) % 15);
      } else {
        bookedCount = 10 + (eventIdx % 10);
      }

      const showSeatStatuses = layoutObj.seats.map((seat, seatIdx) => {
        let status = SeatState.AVAILABLE;
        if (seatIdx < bookedCount) {
          status = SeatState.BOOKED;
        }
        return {
          showId: createdShow.id,
          seatId: seat.id,
          status
        };
      });

      await prisma.showSeatStatus.createMany({
        data: showSeatStatuses
      });
    }
    console.log(`[Seed] Created event ${eventIdx}/${eventsData.length}: "${item.title}" with ${item.timeOffsetsHours.length} showtimes`);
  }

  try {
    const { Redis } = await import('ioredis');
    const redisUrl = process.env.REDIS_URL;
    if (redisUrl) {
      const redis = new Redis(redisUrl, { maxRetriesPerRequest: 1 });
      const keys = await redis.keys('shows:*');
      if (keys.length > 0) {
        await redis.del(...keys);
        console.log(`[Seed] Flushed ${keys.length} cached Redis keys for shows`);
      }
      await redis.quit();
    }
  } catch (err) {
    console.log('[Seed] Redis flush skipped:', err);
  }

  process.stdout.write(`\nDatabase seeded successfully with rich multi-city consumer dataset:\n`);
  process.stdout.write(`- 8 Cities (Mumbai, Delhi NCR, Bengaluru, Hyderabad, Pune, Chennai, Kolkata, Ahmedabad)\n`);
  process.stdout.write(`- 10 Venues across India\n`);
  process.stdout.write(`- 12 Experiences across Movies, Concerts, Theatre, and Sports\n`);
  process.stdout.write(`- 60+ Shows over the next 180 days with live availability badges\n`);
  process.stdout.write(`- Promo Codes: FIRST50, BOOKNOW100, FESTIVE20\n`);
  process.stdout.write(`- Customer: customer@ticketvault.com (Referral: JANE100, Balance: ₹150)\n`);
}

main()
  .catch((e) => {
    process.stderr.write(`${e}\n`);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
