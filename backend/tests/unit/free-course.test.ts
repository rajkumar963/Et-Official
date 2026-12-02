import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createOrderSchema, getProduct, productQuote } from '@et-trader/shared';

process.env.JWT_ACCESS_SECRET = 'test-only-secret-at-least-thirty-two-characters';
process.env.NODE_ENV = 'test';
process.env.RESEND_API_KEY = '';
process.env.ADMIN_EMAILS = 'course-admin@example.com';
process.env.FRONTEND_ORIGINS = 'http://localhost:3000';

test('free course has a zero price and cannot create a payment or apply a coupon', async () => {
  const product = getProduct('trading-foundations')!;
  assert.equal(product.type, 'course');
  assert.equal(productQuote(product).amount, 0);
  assert.throws(() => productQuote(product, 'ET10'));
  const input = {
    productId: product.id,
    network: 'TRC20' as const,
    buyerName: 'Free Learner',
    accessEmail: 'learner@gmail.com',
    whatsapp: '',
    telegram: '',
  };
  assert.equal(createOrderSchema.safeParse(input).success, false);
  const { checkoutConfig, createOrder } = await import('../../src/modules/orders/orders.service');
  await assert.rejects(checkoutConfig('user', product.id), /free/);
  await assert.rejects(createOrder('user', input), /free/);
});

test('admin can add free-course videos and signed-in learners can watch without an order', async (t) => {
  const { app } = await import('../../src/app');
  const { User } = await import('../../src/models/User');
  const { Session } = await import('../../src/models/Session');
  const { ProductSetting } = await import('../../src/models/ProductSetting');
  const { Lesson } = await import('../../src/models/Lesson');
  const { Order } = await import('../../src/models/Order');
  const user = new User({ email: 'course-admin@example.com', emailVerified: true, blocked: false });
  t.mock.method(
    User,
    'findById',
    () => Object.assign(Promise.resolve(user), { select: async () => user }) as never,
  );
  t.mock.method(Session, 'exists', async () => ({ _id: 'session' }) as never);
  t.mock.method(ProductSetting, 'find', async () => [] as never);
  const owns = t.mock.method(Order, 'exists', async () => null);
  const lessons: InstanceType<typeof Lesson>[] = [];
  t.mock.method(Lesson, 'find', () => ({ sort: async () => lessons }) as never);
  t.mock.method(Lesson, 'findOne', () => ({ sort: async () => lessons.at(-1) ?? null }) as never);
  t.mock.method(Lesson, 'create', async (data: object) => {
    const lesson = new Lesson(data);
    lessons.push(lesson);
    return lesson;
  });
  const token = jwt.sign({ sid: 'session' }, process.env.JWT_ACCESS_SECRET!, {
    subject: String(user._id),
    issuer: 'et-trader',
    audience: 'et-trader-web',
  });
  const cookie = `tj_access=${token}`;
  const contentPath = '/api/v1/courses/trading-foundations/content';
  assert.equal((await request(app).get(contentPath)).status, 401);
  const catalog = await request(app).get('/api/v1/admin/products').set('Cookie', cookie);
  assert.equal(catalog.status, 200);
  assert.equal(
    catalog.body.data.find((p: { productId: string }) => p.productId === 'trading-foundations')
      .price,
    0,
  );
  const empty = await request(app).get(contentPath).set('Cookie', cookie);
  assert.deepEqual(empty.body.data.lessons, []);
  const added = await request(app)
    .post('/api/v1/admin/products/trading-foundations/lessons')
    .set('Cookie', cookie)
    .set('Origin', 'http://localhost:3000')
    .send({ title: 'How to start trading', videoUrl: 'https://youtu.be/abcdefghijk' });
  assert.equal(added.status, 201);
  user.email = 'learner@example.com';
  const watched = await request(app).get(contentPath).set('Cookie', cookie);
  assert.equal(watched.status, 200);
  assert.equal(watched.body.data.lessons[0].title, 'How to start trading');
  assert.match(watched.body.data.lessons[0].embedUrl, /abcdefghijk/);
  assert.equal(owns.mock.calls.length, 0);
  assert.equal(
    (
      await request(app)
        .get('/api/v1/courses/basic-to-advanced-course/content')
        .set('Cookie', cookie)
    ).status,
    403,
  );
  assert.equal(owns.mock.calls.length, 1);
  assert.equal(
    (
      await request(app)
        .post('/api/v1/admin/products/trading-foundations/lessons')
        .set('Cookie', cookie)
        .set('Origin', 'http://localhost:3000')
        .send({ title: 'Unauthorized', videoUrl: 'https://youtu.be/abcdefghijk' })
    ).status,
    403,
  );
  user.set('blocked', true);
  assert.equal((await request(app).get(contentPath).set('Cookie', cookie)).status, 403);
});
