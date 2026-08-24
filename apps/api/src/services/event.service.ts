import { EventDto, CreateEventInput, EventType } from '@ticket-booking/shared';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/error.middleware.js';

export class EventService {
  static async listEvents(organiserId?: string): Promise<EventDto[]> {
    const where = organiserId ? { organiserId } : {};
    const events = await prisma.event.findMany({
      where,
      include: {
        _count: {
          select: { shows: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return events.map((e) => ({
      id: e.id,
      organiserId: e.organiserId,
      title: e.title,
      description: e.description,
      type: e.type as EventType,
      durationMin: e.durationMin,
      posterUrl: e.posterUrl,
      showsCount: e._count.shows,
      createdAt: e.createdAt.toISOString(),
      updatedAt: e.updatedAt.toISOString()
    }));
  }

  static async getEventById(id: string): Promise<EventDto> {
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        _count: {
          select: { shows: true }
        }
      }
    });

    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    return {
      id: event.id,
      organiserId: event.organiserId,
      title: event.title,
      description: event.description,
      type: event.type as EventType,
      durationMin: event.durationMin,
      posterUrl: event.posterUrl,
      showsCount: event._count.shows,
      createdAt: event.createdAt.toISOString(),
      updatedAt: event.updatedAt.toISOString()
    };
  }

  static async createEvent(organiserId: string, input: CreateEventInput): Promise<EventDto> {
    const event = await prisma.event.create({
      data: {
        organiserId,
        title: input.title,
        description: input.description,
        type: input.type,
        durationMin: input.durationMin,
        posterUrl: input.posterUrl || null
      }
    });

    return {
      id: event.id,
      organiserId: event.organiserId,
      title: event.title,
      description: event.description,
      type: event.type as EventType,
      durationMin: event.durationMin,
      posterUrl: event.posterUrl,
      showsCount: 0,
      createdAt: event.createdAt.toISOString(),
      updatedAt: event.updatedAt.toISOString()
    };
  }
}
