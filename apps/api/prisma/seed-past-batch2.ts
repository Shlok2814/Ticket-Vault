import { PrismaClient, UserRole, EventType, SeatCategory, SeatState } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const organiser = await prisma.user.findFirst({
    where: { role: UserRole.ORGANISER }
  });

  if (!organiser) {
    process.stderr.write('No organiser found\n');
    return;
  }

  const venues = await prisma.venue.findMany({
    include: { seatLayouts: { include: { seats: true } } }
  });

  if (venues.length === 0) {
    process.stderr.write('No venues found\n');
    return;
  }

  const newPastEvents = [
    {
      title: 'Dua Lipa: Radical Optimism Tour',
      description: 'Global pop sensation Dua Lipa performs her chart-topping dance-pop anthems with dazzling choreography, lasers, and high-energy live band arrangements.',
      type: EventType.CONCERT,
      durationMin: 135,
      posterUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=800&auto=format&fit=crop&q=80',
      venueCity: 'Mumbai',
      prices: { premium: 3500, standard: 1800, economy: 850 },
      timeOffsetsDays: [-40, -38]
    },
    {
      title: 'Interstellar 10th Anniversary: IMAX 70mm Special',
      description: 'Christopher Nolan\'s sci-fi epic returns to the giant screen with Hans Zimmer\'s thunderous organ score and mind-bending black hole visuals.',
      type: EventType.MOVIE,
      durationMin: 169,
      posterUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80',
      venueCity: 'Mumbai',
      prices: { premium: 600, standard: 350, economy: 200 },
      timeOffsetsDays: [-50, -48]
    },
    {
      title: 'The Lion King: The Broadway Musical',
      description: 'Disney\'s award-winning masterpiece brought to life with life-sized puppet artistry, Julie Taymor\'s visionary direction, and the timeless music of Elton John.',
      type: EventType.THEATRE,
      durationMin: 150,
      posterUrl: 'https://images.unsplash.com/photo-1518834107812-67b0b7c58434?w=800&auto=format&fit=crop&q=80',
      venueCity: 'Delhi NCR',
      prices: { premium: 2800, standard: 1500, economy: 750 },
      timeOffsetsDays: [-25, -24]
    },
    {
      title: 'IPL 2024 Grand Final Championship Clash',
      description: 'The electrifying conclusion to the premier cricket league. Unbelievable catches, six-hitting spectacles, and unforgettable trophy celebrations.',
      type: EventType.SPORTS,
      durationMin: 240,
      posterUrl: 'https://images.unsplash.com/photo-1531415074868-036b107e775a?w=800&auto=format&fit=crop&q=80',
      venueCity: 'Chennai',
      prices: { premium: 4500, standard: 2200, economy: 950 },
      timeOffsetsDays: [-75, -74]
    },
    {
      title: 'Ed Sheeran: Mathematics (+ - = ÷ x) Stadium Tour',
      description: 'The loop pedal maestro in a 360-degree rotating stadium stage with pyro towers, acoustic sing-alongs, and iconic global hits.',
      type: EventType.CONCERT,
      durationMin: 160,
      posterUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=800&auto=format&fit=crop&q=80',
      venueCity: 'Pune',
      prices: { premium: 3800, standard: 1950, economy: 900 },
      timeOffsetsDays: [-80, -78]
    }
  ];

  const now = new Date();

  for (const item of newPastEvents) {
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

  process.stdout.write('Added 5 additional past events successfully!\n');
}

main()
  .catch((e) => {
    process.stderr.write(String(e) + '\n');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
