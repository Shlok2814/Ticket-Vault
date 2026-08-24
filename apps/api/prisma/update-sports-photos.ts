import { PrismaClient, EventType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const sportsPhotos: Record<string, string> = {
    "ICC Men's Cricket World Cup Final 2023": 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80',
    "IPL 2024 Grand Final Championship Clash": 'https://images.unsplash.com/photo-1531415074868-036b107e775a?w=800&auto=format&fit=crop&q=80',
    "ICC Men's Cricket World Cup Final": 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80',
    "Super League Derby: Championship Finals": 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800&auto=format&fit=crop&q=80',
    "T20 Premier Derby: Mumbai vs Bangalore": 'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?w=800&auto=format&fit=crop&q=80'
  };

  const fallbackSportsPhoto = 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80';

  const sportsEvents = await prisma.event.findMany({
    where: { type: EventType.SPORTS }
  });

  for (const ev of sportsEvents) {
    const matchedUrl = sportsPhotos[ev.title] || fallbackSportsPhoto;
    await prisma.event.update({
      where: { id: ev.id },
      data: { posterUrl: matchedUrl }
    });
    process.stdout.write(`Updated sports event "${ev.title}" with image\n`);
  }

  process.stdout.write(`Done updating all ${sportsEvents.length} sports events!\n`);
}

main()
  .catch((e) => {
    process.stderr.write(String(e) + '\n');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
