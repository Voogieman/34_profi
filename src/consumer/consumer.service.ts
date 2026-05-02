import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import type { ChannelWrapper } from 'amqp-connection-manager';
import type { ConsumeMessage } from 'amqplib';
import { EventMessage, PRODUCER_QUEUE, TELEGRAM_QUEUE } from '../common/contracts';
import { RabbitMqService } from '../common/rabbitmq.service';

@Injectable()
export class ConsumerService implements OnModuleInit {
  private readonly logger = new Logger(ConsumerService.name);
  private channel?: ChannelWrapper;

  constructor(private readonly rabbitMq: RabbitMqService) {}

  async onModuleInit(): Promise<void> {
    this.channel = await this.rabbitMq.consume(PRODUCER_QUEUE, async (message, controls) => {
      await this.handleMessage(message, controls.ack, controls.nack);
    });
    this.logger.log('Consumer subscribed to events queue');
  }

  private parseMessage(message: ConsumeMessage): EventMessage {
    const raw = message.content.toString();
    return JSON.parse(raw) as EventMessage;
  }

  private async handleMessage(
    message: ConsumeMessage,
    ack: () => void,
    nack: (requeue?: boolean) => void,
  ): Promise<void> {
    try {
      const event = this.parseMessage(message);
      this.logger.log(`Event ${event.eventId} received (${event.type})`);
      await this.rabbitMq.publish(TELEGRAM_QUEUE, event);
      ack();
      this.logger.log(`Event ${event.eventId} acknowledged`);
    } catch (error) {
      this.logger.error('Event processing failed', error as Error);
      nack(true);
    }
  }
}
