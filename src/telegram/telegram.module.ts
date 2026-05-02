import { Module } from '@nestjs/common';
import { RabbitMqService } from '../common/rabbitmq.service';
import { TelegramService } from './telegram.service';

@Module({
  providers: [TelegramService, RabbitMqService],
})
export class TelegramModule {}
