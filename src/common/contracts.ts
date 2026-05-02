import { IsNotEmpty, IsObject, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const PRODUCER_QUEUE = 'events.queue';
export const TELEGRAM_QUEUE = 'telegram.queue';

export function getDlqName(queue: string): string {
  return `${queue}.dlq`;
}

export class PublishEventDto {
  @ApiPropertyOptional({
    description: 'Client-provided idempotency key (UUID)',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  eventId?: string;

  @ApiProperty({ example: 'invoice.created' })
  @IsString()
  @IsNotEmpty()
  type!: string;

  @ApiProperty({ example: { invoiceId: 'inv-1', amount: 120.55 } })
  @IsObject()
  payload!: Record<string, unknown>;
}

export interface EventMessage {
  eventId: string;
  type: string;
  payload: Record<string, unknown>;
  occurredAt: string;
}
