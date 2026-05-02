import { ProducerService } from './producer.service';
import { IdempotencyService } from '../common/idempotency.service';
import { RabbitMqService } from '../common/rabbitmq.service';

describe('ProducerService', () => {
  it('retries publish on transient error', async () => {
    const publish = jest
      .fn()
      .mockRejectedValueOnce(new Error('temporary'))
      .mockResolvedValueOnce(undefined);
    const rabbit = { publish } as unknown as RabbitMqService;
    const idempotency = new IdempotencyService();
    const service = new ProducerService(rabbit, idempotency);

    const result = await service.sendEvent({
      type: 'user.created',
      payload: { userId: '123' },
    });

    expect(result.eventId).toBeDefined();
    expect(publish).toHaveBeenCalledTimes(2);
  });

  it('does not publish duplicate eventId twice', async () => {
    const publish = jest.fn().mockResolvedValue(undefined);
    const rabbit = { publish } as unknown as RabbitMqService;
    const idempotency = new IdempotencyService();
    const service = new ProducerService(rabbit, idempotency);

    const input = {
      eventId: '11111111-1111-1111-1111-111111111111',
      type: 'user.created',
      payload: { userId: '123' },
    };

    const first = await service.sendEvent(input);
    const second = await service.sendEvent(input);

    expect(first.eventId).toBe(second.eventId);
    expect(publish).toHaveBeenCalledTimes(1);
  });
});
