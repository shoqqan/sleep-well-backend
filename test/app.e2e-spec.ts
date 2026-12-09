import { Test } from '@nestjs/testing';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/setup-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { localMinutesOfDay } from '../src/common/time/local-time.js';

const TZ = 'Asia/Almaty';
const email = `e2e-${Date.now()}@sleepwell.test`;

describe('SleepWell API (e2e)', () => {
  let app: NestFastifyApplication;
  let prisma: PrismaService;
  let token: string;

  const auth = () => ({ authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    );
    await setupApp(app);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('rejects requests without a token', async () => {
    const res = await app.inject({ method: 'GET', url: '/me' });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual({
      status: 401,
      message: 'Missing access token',
    });
  });

  it('registers and owns the free items', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email, password: 'sleepwell123', name: 'E2E', timezone: TZ },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.access_token).toEqual(expect.any(String));
    expect(body.user).toMatchObject({ email, coins: 0, onboarded: false });
    expect(body.user.active_sky_item.slug).toBe('star');
  });

  it('refuses a duplicate email', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email, password: 'sleepwell123', name: 'E2E' },
    });
    expect(res.statusCode).toBe(409);
  });

  it('logs in', async () => {
    const bad = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email, password: 'wrong-password' },
    });
    expect(bad.statusCode).toBe(401);

    const res = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: email.toUpperCase(), password: 'sleepwell123' },
    });
    expect(res.statusCode).toBe(200);
    token = res.json().access_token;
  });

  it('finishes onboarding with a schedule that ends now', async () => {
    const wakeNow = localMinutesOfDay(new Date(), TZ);
    const res = await app.inject({
      method: 'PATCH',
      url: '/me',
      headers: auth(),
      payload: {
        birth_year: 2002,
        sleep_goal_minutes: 480,
        wake_minutes: wakeNow,
        onboarded: true,
      },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ birth_year: 2002, onboarded: true });
  });

  it('tracks a night and pays a BRIGHT reward', async () => {
    const start = await app.inject({
      method: 'POST',
      url: '/sleep/start',
      headers: auth(),
    });
    expect(start.statusCode).toBe(201);
    const sessionId = start.json().id;

    const again = await app.inject({
      method: 'POST',
      url: '/sleep/start',
      headers: auth(),
    });
    expect(again.statusCode).toBe(409);

    const current = await app.inject({
      method: 'GET',
      url: '/sleep/current',
      headers: auth(),
    });
    expect(current.json().session.id).toBe(sessionId);

    // Pretend the user fell asleep 8h10m ago.
    await prisma.sleepSession.update({
      where: { id: sessionId },
      data: { startedAt: new Date(Date.now() - 490 * 60_000) },
    });

    const finish = await app.inject({
      method: 'POST',
      url: `/sleep/${sessionId}/finish`,
      headers: auth(),
    });
    expect(finish.statusCode).toBe(200);
    expect(finish.json()).toMatchObject({
      reward: { stage: 'BRIGHT', coins: 500 },
      streak: { current: 1, best: 1, extended: true },
      coins: 500,
    });

    const sky = await app.inject({
      method: 'GET',
      url: '/sky?range=week',
      headers: auth(),
    });
    expect(sky.statusCode).toBe(200);
    expect(sky.json().nights).toHaveLength(1);
    expect(sky.json().stats).toEqual({
      nights: 1,
      bright: 1,
      coins_earned: 500,
    });

    const night = await app.inject({
      method: 'GET',
      url: `/sky/nights/${sessionId}`,
      headers: auth(),
    });
    expect(night.json()).toMatchObject({
      id: sessionId,
      goal_minutes: 480,
      stage: 'BRIGHT',
    });
  });

  it('validates sky query params', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/sky?range=year',
      headers: auth(),
    });
    expect(res.statusCode).toBe(400);
  });

  it('buys and activates items with enough coins only', async () => {
    const shop = await app.inject({
      method: 'GET',
      url: '/shop/items',
      headers: auth(),
    });
    const items = shop.json().items as { id: string; slug: string }[];
    const fullMoon = items.find((i) => i.slug === 'full-moon');
    if (!fullMoon) throw new Error('seed is missing full-moon');

    const poor = await app.inject({
      method: 'POST',
      url: `/shop/items/${fullMoon.id}/purchase`,
      headers: auth(),
    });
    expect(poor.statusCode).toBe(400);
    expect(poor.json().message).toBe('Not enough coins');

    const notOwned = await app.inject({
      method: 'POST',
      url: `/shop/items/${fullMoon.id}/activate`,
      headers: auth(),
    });
    expect(notOwned.statusCode).toBe(403);

    await prisma.user.update({ where: { email }, data: { coins: 2000 } });

    const bought = await app.inject({
      method: 'POST',
      url: `/shop/items/${fullMoon.id}/purchase`,
      headers: auth(),
    });
    expect(bought.statusCode).toBe(200);
    expect(bought.json().coins).toBe(500);

    const activated = await app.inject({
      method: 'POST',
      url: `/shop/items/${fullMoon.id}/activate`,
      headers: auth(),
    });
    const active = activated
      .json()
      .items.find((i: { active: boolean }) => i.active);
    expect(active.slug).toBe('full-moon');
  });

  it('serves public community stats', async () => {
    const res = await app.inject({ method: 'GET', url: '/community/stats' });
    expect(res.statusCode).toBe(200);
    expect(res.json().dreamers).toBeGreaterThan(0);
  });
});
