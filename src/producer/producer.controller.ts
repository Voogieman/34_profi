import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventMessage, PublishEventDto } from '../common/contracts';
import { ProducerService } from './producer.service';

@ApiTags('producer')
@Controller('events')
export class ProducerController {
  constructor(private readonly producerService: ProducerService) {}

  @Post()
  @ApiOperation({ summary: 'Publish event to RabbitMQ' })
  @ApiBody({ type: PublishEventDto })
  @ApiCreatedResponse({ description: 'Published event payload with eventId' })
  async publish(@Body() dto: PublishEventDto): Promise<EventMessage> {
    return this.producerService.sendEvent(dto);
  }
}
