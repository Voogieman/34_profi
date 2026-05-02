import { Module } from '@nestjs/common';
import { IdempotencyService } from '../common/idempotency.service';
import { RabbitMqService } from '../common/rabbitmq.service';
import { ProducerController } from './producer.controller';
import { ProducerService } from './producer.service';

@Module({
  controllers: [ProducerController],
  providers: [ProducerService, RabbitMqService, IdempotencyService],
})
export class ProducerModule {}
