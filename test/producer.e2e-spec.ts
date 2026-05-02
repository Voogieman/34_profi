import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { ProducerModule } from '../src/producer/producer.module';
import { ProducerService } from '../src/producer/producer.service';

describe('ProducerController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ProducerModule],
    })
      .overrideProvider(ProducerService)
      .useValue({
        sendEvent: jest.fn(async (input: { type: string; payload: Record<string, unknown> }) => ({
          eventId: '11111111-1111-1111-1111-111111111111',
          type: input.type,
          payload: input.payload,
          occurredAt: new Date().toISOString(),
        })),
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /events publishes event', async () => {
    await request(app.getHttpServer())
      .post('/events')
      .send({
        type: 'invoice.created',
        payload: { invoiceId: 'inv-1' },
      })
      .expect(201)
      .expect((res) => {
        expect(res.body.eventId).toBeDefined();
        expect(res.body.type).toBe('invoice.created');
      });
  });
});
