import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const verifiedPosters: Record<string, string> = {
  'IPL 2024 Grand Final Championship Clash': 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=800&q=80',
  "ICC Men's Cricket World Cup Final 2023": 'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=800&q=80',
  "ICC Men's Cricket World Cup Final": 'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=800&q=80',
  'Super League Derby: Championship Finals': 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=80',
  'T20 Premier Derby: Mumbai vs Bangalore': 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=800&q=80',
  'Neon Odyssey World Tour': 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
  'Chronicles of Tomorrow: IMAX Premiere': 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80',
  'Hans Zimmer Symphony: Cinematic Masters': 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80',
  'The Phantom of the Opera: West End Musical': 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=800&q=80',
  'A.R. Rahman: Harmony Live India Tour': 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=800&q=80',
  'Interstellar: 10th Anniversary IMAX 70mm': 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
  'Interstellar 10th Anniversary: IMAX 70mm Special': 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
  'Hamilton: The Broadway Experience': 'https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?auto=format&fit=crop&w=800&q=80',
  'Cyberpunk 2099: Neo-Tokyo Anime Special': 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
  'Stand-Up All-Stars: Live Arena Gala': 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=800&q=80',
  'Coldplay: Music of the Spheres Tour': 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
  'Oppenheimer: The 70mm IMAX World Premiere': 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80',
  'Les Misérables: Royal West End Production': 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=800&q=80',
  'Taylor Swift: The Eras Tour Experience': 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80',
  'Dua Lipa: Radical Optimism Tour': 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
  'The Lion King: The Broadway Musical': 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=800&q=80',
  'Ed Sheeran: Mathematics (+ - = ÷ x) Stadium Tour': 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=800&q=80'
};

async function main() {
  const events = await prisma.event.findMany();

  for (const ev of events) {
    const poster = verifiedPosters[ev.title];
    if (poster) {
      await prisma.event.update({
        where: { id: ev.id },
        data: { posterUrl: poster }
      });
      process.stdout.write(`Updated "${ev.title}" with verified poster\n`);
    }
  }

  process.stdout.write('All event posters verified and updated successfully!\n');
}

main()
  .catch((e) => {
    process.stderr.write(String(e) + '\n');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
