import { Module } from '@nestjs/common';
import { RabbitMqService } from '../common/rabbitmq.service';
import { ConsumerService } from './consumer.service';

@Module({
  providers: [ConsumerService, RabbitMqService],
})
export class ConsumerModule {}
