import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConsumerModule } from './consumer/consumer.module';
import { ProducerModule } from './producer/producer.module';
import { TelegramModule } from './telegram/telegram.module';

async function bootstrapProducer(): Promise<void> {
  const app = await NestFactory.create(ProducerModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('Producer API')
    .setDescription('RabbitMQ event producer API')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
}

async function bootstrapConsumer(): Promise<void> {
  await NestFactory.createApplicationContext(ConsumerModule);
}

async function bootstrapTelegram(): Promise<void> {
  await NestFactory.createApplicationContext(TelegramModule);
}

async function bootstrap(): Promise<void> {
  const role = process.argv[2] ?? process.env.SERVICE_ROLE ?? 'producer';
  if (role === 'producer') {
    await bootstrapProducer();
    return;
  }
  if (role === 'consumer') {
    await bootstrapConsumer();
    return;
  }
  if (role === 'telegram') {
    await bootstrapTelegram();
    return;
  }
  throw new Error(`Unknown role: ${role}`);
}

void bootstrap();
