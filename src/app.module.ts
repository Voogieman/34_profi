import { Module } from '@nestjs/common';
import { ConsumerModule } from './consumer/consumer.module';
import { ProducerModule } from './producer/producer.module';
import { TelegramModule } from './telegram/telegram.module';

@Module({
  imports: [ProducerModule, ConsumerModule, TelegramModule],
})
export class AppModule {}
