import { PrismaClient, UserRole, EventType, SeatCategory, SeatState } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const organiser = await prisma.user.findFirst({
    where: { role: UserRole.ORGANISER }
  });

  if (!organiser) {
    process.stderr.write('No organiser found in database\n');
    return;
  }

  const venues = await prisma.venue.findMany({
    include: { seatLayouts: { include: { seats: true } } }
  });

  if (venues.length === 0) {
    process.stderr.write('No venues found in database\n');
    return;
  }

  const pastEventsData = [
    {
      title: 'Coldplay: Music of the Spheres Tour',
      description: 'The monumental sold-out stadium tour featuring LED wristbands, planetary visuals, cosmic laser cannons, and timeless global anthems.',
      type: EventType.CONCERT,
      durationMin: 150,
      posterUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&auto=format&fit=crop&q=80',
      venueCity: 'Ahmedabad',
      prices: { premium: 3999, standard: 1999, economy: 999 },
      timeOffsetsDays: [-30, -28]
    },
    {
      title: 'Oppenheimer: The 70mm IMAX World Premiere',
      description: 'Historical cinematic world premiere captured on uncropped 15-perf 70mm IMAX film with monumental analog sound mastering.',
      type: EventType.MOVIE,
      durationMin: 180,
      posterUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
      venueCity: 'Hyderabad',
      prices: { premium: 650, standard: 400, economy: 250 },
      timeOffsetsDays: [-21, -20]
    },
    {
      title: "ICC Men's Cricket World Cup Final 2023",
      description: 'The historic cricket championship final watched by 130,000 roaring spectators live under the blinding stadium floodlights.',
      type: EventType.SPORTS,
      durationMin: 480,
      posterUrl: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80',
      venueCity: 'Ahmedabad',
      prices: { premium: 4999, standard: 2499, economy: 1199 },
      timeOffsetsDays: [-60, -59]
    },
    {
      title: 'Les Misérables: Royal West End Production',
      description: 'The timeless theatrical epic of passion and redemption with 40-piece live West End orchestral accompaniment.',
      type: EventType.THEATRE,
      durationMin: 175,
      posterUrl: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800&auto=format&fit=crop&q=80',
      venueCity: 'Bengaluru',
      prices: { premium: 2200, standard: 1300, economy: 650 },
      timeOffsetsDays: [-15, -14]
    },
    {
      title: 'Taylor Swift: The Eras Tour Experience',
      description: 'A grand 3-hour journey through musical eras featuring jaw-dropping stage transitions, acoustic sets, and cinematic visuals.',
      type: EventType.CONCERT,
      durationMin: 195,
      posterUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80',
      venueCity: 'Mumbai',
      prices: { premium: 4500, standard: 2200, economy: 1100 },
      timeOffsetsDays: [-45, -44]
    }
  ];

  const now = new Date();

  for (const item of pastEventsData) {
    let chosenVenue = venues.find((v) => v.city.toLowerCase() === item.venueCity.toLowerCase()) || venues[0];
    const layout = chosenVenue.seatLayouts[0];

    if (!layout || !layout.seats || layout.seats.length === 0) continue;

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

    for (const offsetDays of item.timeOffsetsDays) {
      const startTime = new Date(now.getTime() + offsetDays * 24 * 60 * 60 * 1000);
      const endTime = new Date(startTime.getTime() + item.durationMin * 60 * 1000);

      const createdShow = await prisma.show.create({
        data: {
          eventId: createdEvent.id,
          venueId: chosenVenue.id,
          seatLayoutId: layout.id,
          startTime,
          endTime,
          holdTtlMinutes: 10,
          maxSeatsPerUser: 6,
          isCancelled: false
        }
      });

      await prisma.showCategoryPricing.createMany({
        data: [
          { showId: createdShow.id, category: SeatCategory.PREMIUM, price: item.prices.premium },
          { showId: createdShow.id, category: SeatCategory.STANDARD, price: item.prices.standard },
          { showId: createdShow.id, category: SeatCategory.ECONOMY, price: item.prices.economy }
        ]
      });

      const showSeatStatusData = layout.seats.map((s) => ({
        showId: createdShow.id,
        seatId: s.id,
        status: SeatState.BOOKED,
        version: 1
      }));

      await prisma.showSeatStatus.createMany({
        data: showSeatStatusData
      });
    }
  }

  process.stdout.write('Added 5 past events successfully with concluded shows!\n');
}

main()
  .catch((e) => {
    process.stderr.write(String(e) + '\n');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
