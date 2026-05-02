import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import {
  ChannelWrapper,
  connect,
  type AmqpConnectionManager,
} from 'amqp-connection-manager';
import type { Channel, ConsumeMessage, Options } from 'amqplib';
import { getDlqName } from './contracts';

@Injectable()
export class RabbitMqService implements OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqService.name);
  private readonly url = process.env.RABBITMQ_URL ?? 'amqp://localhost:5672';
  private readonly queueMessageTtlMs = Number(process.env.QUEUE_MESSAGE_TTL_MS ?? '60000');
  private connection?: AmqpConnectionManager;

  private async ensureQueueTopology(ch: Channel, queue: string): Promise<void> {
    const dlq = getDlqName(queue);
    await ch.assertQueue(dlq, { durable: true });
    await ch.assertQueue(queue, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': '',
        'x-dead-letter-routing-key': dlq,
        'x-message-ttl': this.queueMessageTtlMs,
      },
    });
  }

  private getConnection(): AmqpConnectionManager {
    if (!this.connection) {
      this.connection = connect([this.url]);
      this.connection.on('connect', () => {
        this.logger.log(`Connected to RabbitMQ: ${this.url}`);
      });
      this.connection.on('disconnect', (params) => {
        this.logger.warn(`RabbitMQ disconnected: ${params.err?.message ?? 'unknown'}`);
      });
    }
    return this.connection;
  }

  async publish(queue: string, body: unknown, options?: Options.Publish): Promise<void> {
    const channel = this.getConnection().createChannel({
      setup: async (ch: Channel) => {
        await this.ensureQueueTopology(ch, queue);
      },
    });

    await channel.sendToQueue(queue, Buffer.from(JSON.stringify(body)), {
      deliveryMode: 2,
      contentType: 'application/json',
      ...options,
    });
  }

  async consume(
    queue: string,
    onMessage: (message: ConsumeMessage, controls: { ack: () => void; nack: (requeue?: boolean) => void }) => Promise<void>,
  ): Promise<ChannelWrapper> {
    const channel = this.getConnection().createChannel({
      setup: async (ch: Channel) => {
        await this.ensureQueueTopology(ch, queue);
        await ch.prefetch(1);
        await ch.consume(queue, async (message: ConsumeMessage | null) => {
          if (!message) {
            return;
          }
          await onMessage(message, {
            ack: () => ch.ack(message),
            nack: (requeue = true) => ch.nack(message, false, requeue),
          });
        });
      },
    });

    return channel;
  }

  async onModuleDestroy(): Promise<void> {
    await this.connection?.close();
  }
}
