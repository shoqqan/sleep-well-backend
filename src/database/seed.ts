/**
 * Seeds the sky item catalog (always) and, with SEED_DEMO=true,
 * a demo account with 30 nights of history for screenshots and the defense.
 *
 * Dev:  pnpm db:seed            Prod: node dist/database/seed.js
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { PrismaClient, type SkyItem } from '../generated/prisma/client.js';
import { SleepStage } from '../generated/prisma/enums.js';
import { localMinutesOfDay, nightDateFor } from '../common/time/local-time.js';
import {
  calculateReward,
  nextStreak,
  type StreakState,
} from '../sleep/sleep-rules.js';

const SKY_ITEMS = [
  {
    slug: 'star',
    name: 'Star',
    price: 0,
    description: 'Your first light. Every great sky starts with one star.',
  },
  {
    slug: 'crescent-moon',
    name: 'Crescent Moon',
    price: 0,
    description: 'A calm moon for steady, regular nights.',
  },
  {
    slug: 'full-moon',
    name: 'Full Moon',
    price: 1500,
    description: 'Shines after a full night of sleep.',
  },
  {
    slug: 'comet',
    name: 'Comet',
    price: 3000,
    description: 'For nights when you fall asleep fast.',
  },
  {
    slug: 'planet',
    name: 'Planet',
    price: 6000,
    description: 'A whole world grows from a strong streak.',
  },
  {
    slug: 'nebula',
    name: 'Nebula',
    price: 10000,
    description: 'The rarest glow in the night sky.',
  },
] as const;

const DEMO_EMAIL = 'demo@sleepwell.app';
const DEMO_TZ = 'Asia/Almaty';
const DEMO_NIGHTS = 30;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function seedSkyItems(): Promise<SkyItem[]> {
  return Promise.all(
    SKY_ITEMS.map((item, index) =>
      prisma.skyItem.upsert({
        where: { slug: item.slug },
        update: {
          name: item.name,
          price: item.price,
          description: item.description,
          sortOrder: index,
        },
        create: {
          ...item,
          imagePath: `/static/sky/${item.slug}.png`,
          sortOrder: index,
        },
      }),
    ),
  );
}

/** Deterministic pseudo-random numbers so the demo looks the same every time. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    return state / 2 ** 31;
  };
}

async function seedDemoUser(items: SkyItem[]): Promise<void> {
  await prisma.user.deleteMany({ where: { email: DEMO_EMAIL } });

  const owned = items.filter((i) =>
    ['star', 'crescent-moon', 'full-moon', 'comet'].includes(i.slug),
  );
  const user = await prisma.user.create({
    data: {
      email: DEMO_EMAIL,
      name: 'Demo Dreamer',
      passwordHash: await argon2.hash(
        process.env.SEED_DEMO_PASSWORD ?? 'sleepwell123',
      ),
      birthYear: 2003,
      timezone: DEMO_TZ,
      onboardedAt: new Date(),
      ownedItems: { create: owned.map((i) => ({ skyItemId: i.id })) },
    },
  });

  const random = seeded(42);
  let streak: StreakState = { current: 0, best: 0, lastNight: null };
  let coins = 0;
  const today = new Date();

  for (let daysAgo = DEMO_NIGHTS; daysAgo >= 1; daysAgo--) {
    const recent = daysAgo <= 5; // keep the last nights bright so the streak is alive
    if (!recent && random() < 0.12) continue; // some nights without tracking
    // Bedtime around 23:00 Almaty (18:00 UTC), 6.5–8.5 h of sleep.
    const startedAt = new Date(today);
    startedAt.setUTCDate(startedAt.getUTCDate() - daysAgo);
    startedAt.setUTCHours(
      17,
      recent ? 50 : 30 + Math.round(random() * 60),
      0,
      0,
    );
    const duration = recent
      ? Math.round(485 + random() * 25)
      : Math.round(390 + random() * 120);
    const endedAt = new Date(startedAt.getTime() + duration * 60_000);

    const reward = calculateReward({
      durationMinutes: duration,
      goalMinutes: user.sleepGoalMinutes,
      scheduledWakeMinutes: user.wakeMinutes,
      actualWakeMinutes: localMinutesOfDay(endedAt, DEMO_TZ),
    });
    const night = nightDateFor(startedAt, DEMO_TZ);
    streak = nextStreak(streak, reward.stage, night);
    coins += reward.coins;

    await prisma.sleepSession.create({
      data: {
        userId: user.id,
        startedAt,
        endedAt,
        durationMinutes: reward.countedMinutes,
        nightDate: night,
        stage: reward.stage,
        coinsEarned: reward.coins,
        skyItemId:
          reward.stage === SleepStage.BRIGHT
            ? owned[Math.floor(random() * owned.length)].id
            : owned[0].id,
      },
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      coins,
      currentStreak: streak.current,
      bestStreak: streak.best,
      lastStreakNight: streak.lastNight,
      activeSkyItemId: owned[1].id,
    },
  });
  console.log(
    `Demo user ${DEMO_EMAIL}: ${coins} coins, streak ${streak.current}`,
  );
}

async function main(): Promise<void> {
  const items = await seedSkyItems();
  console.log(`Seeded ${items.length} sky items`);
  if (process.env.SEED_DEMO === 'true') await seedDemoUser(items);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
