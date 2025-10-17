import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { Event } from './entities/event.entity';
import { CreateEventDto } from './dto/create-event.dto';

@Injectable()
export class EventsService {
  private readonly MAX_EVENTS = 10000;

  constructor(
    @InjectRepository(Event)
    private readonly eventRepository: Repository<Event>,
  ) {}

  async create(createEventDto: CreateEventDto): Promise<Event> {
    // Check max events limit
    const count = await this.eventRepository.count();
    if (count >= this.MAX_EVENTS) {
      throw new BadRequestException(
        `Maximum number of events (${this.MAX_EVENTS}) reached.`,
      );
    }

    const startTime = new Date(createEventDto.startTime);
    const endTime = new Date(createEventDto.endTime);

    if (endTime <= startTime) {
      throw new BadRequestException('End time must be after start time.');
    }

    // Create event
    const event = this.eventRepository.create({
      ...createEventDto,
      startTime,
      endTime,
    });

    const savedEvent = await this.eventRepository.save(event);

    // Check for conflicts
    const conflicts = await this.findConflictingEvents(savedEvent);
    if (conflicts.length > 0) {
      savedEvent.hasConflict = true;
      savedEvent.conflictingEvents = conflicts;
    }

    return savedEvent;
  }

  async findAll(): Promise<Event[]> {
    return this.eventRepository.find({
      order: {
        startTime: 'ASC',
      },
    });
  }

  // Helper method
  private async findConflictingEvents(event: Event): Promise<Event[]> {
    const allEvents = await this.eventRepository.find({
      where: [
        {
          startTime: Between(event.startTime, event.endTime),
        },
        {
          endTime: Between(event.startTime, event.endTime),
        },
        {
          startTime: LessThanOrEqual(event.startTime),
          endTime: MoreThanOrEqual(event.endTime),
        },
      ],
    });

    return allEvents.filter((e) => {
      if (e.id === event.id) return false;
      
      return this.eventsOverlap(
        event.startTime,
        event.endTime,
        e.startTime,
        e.endTime,
      );
    });
  }

  private eventsOverlap(
    start1: Date,
    end1: Date,
    start2: Date,
    end2: Date,
  ): boolean {
    return start1 < end2 && start2 < end1;
  }
}