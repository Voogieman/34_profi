import { Injectable } from '@nestjs/common';
import { EventMessage } from './contracts';

@Injectable()
export class IdempotencyService {
  private readonly ttlMs = Number(process.env.IDEMPOTENCY_TTL_MS ?? '3600000');
  private readonly store = new Map<string, { event: EventMessage; expiresAt: number }>();

  get(eventId: string): EventMessage | null {
    const current = this.store.get(eventId);
    if (!current) {
      return null;
    }

    if (Date.now() > current.expiresAt) {
      this.store.delete(eventId);
      return null;
    }

    return current.event;
  }

  put(event: EventMessage): void {
    this.store.set(event.eventId, {
      event,
      expiresAt: Date.now() + this.ttlMs,
    });
  }
}
