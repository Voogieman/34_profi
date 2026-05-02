import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import axios from 'axios';
import type { ChannelWrapper } from 'amqp-connection-manager';
import type { ConsumeMessage } from 'amqplib';
import { EventMessage, TELEGRAM_QUEUE } from '../common/contracts';
import { RabbitMqService } from '../common/rabbitmq.service';

@Injectable()
export class TelegramService implements OnModuleInit {
  private readonly logger = new Logger(TelegramService.name);
  private channel?: ChannelWrapper;
  private readonly token = process.env.TELEGRAM_BOT_TOKEN ?? '';

  constructor(private readonly rabbitMq: RabbitMqService) {}

  async onModuleInit(): Promise<void> {
    this.channel = await this.rabbitMq.consume(TELEGRAM_QUEUE, async (message, controls) => {
      await this.handleMessage(message, controls.ack, controls.nack);
    });
    this.logger.log('Telegram service subscribed to telegram queue');
  }

  private async handleMessage(
    message: ConsumeMessage,
    ack: () => void,
    nack: (requeue?: boolean) => void,
  ): Promise<void> {
    try {
      const event = JSON.parse(message.content.toString()) as EventMessage;
      await this.sendTelegram(event);
      ack();
      this.logger.log(`Telegram message sent for ${event.eventId}`);
    } catch (error) {
      this.logger.error('Telegram delivery failed', error as Error);
      nack(true);
    }
  }

  private async sendTelegram(event: EventMessage): Promise<void> {
    if (!this.token) {
      this.logger.warn('TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is missing; skip sending');
      return;
    }

    const text = `Event: ${event.type}\nID: ${event.eventId}\nPayload: ${JSON.stringify(event.payload)}`;
    const url = `https://api.telegram.org/bot${this.token}/sendMessage`;

    await axios.post(url, {
      token: this.token,
      text,
    });
  }
}
