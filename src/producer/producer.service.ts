import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import {
  EventMessage,
  PRODUCER_QUEUE,
  PublishEventDto,
} from '../common/contracts';
import { IdempotencyService } from '../common/idempotency.service';
import { RabbitMqService } from '../common/rabbitmq.service';

@Injectable()
export class ProducerService {
  private readonly logger = new Logger(ProducerService.name);
  private readonly maxAttempts = 3;

  constructor(
    private readonly rabbitMq: RabbitMqService,
    private readonly idempotency: IdempotencyService,
  ) {}

  async sendEvent(input: PublishEventDto): Promise<EventMessage> {
    if (input.eventId) {
      const existing = this.idempotency.get(input.eventId);
      if (existing) {
        this.logger.log(`Duplicate event ${input.eventId} detected, returning cached response`);
        return existing;
      }
    }

    const event: EventMessage = {
      eventId: input.eventId ?? uuidv4(),
      type: input.type,
      payload: input.payload,
      occurredAt: new Date().toISOString(),
    };

    let lastError: unknown;
    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      try {
        await this.rabbitMq.publish(PRODUCER_QUEUE, event, {
          messageId: event.eventId,
          timestamp: Date.now(),
        });
        this.idempotency.put(event);
        this.logger.log(`Event ${event.eventId} published on attempt ${attempt}`);
        return event;
      } catch (error) {
        lastError = error;
        this.logger.warn(`Publish attempt ${attempt} failed for ${event.eventId}`);
        await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
      }
    }

    throw lastError;
  }
}
