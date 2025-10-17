import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, ILike, LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { Event } from './entities/event.entity';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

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

  async findByDate(date: string): Promise<Event[]> {
    const targetDate = new Date(date);
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
  
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const events = await this.eventRepository.find({
      where: [
        {
          startTime: Between(startOfDay, endOfDay),
        },
        {
          endTime: Between(startOfDay, endOfDay),
        },
        {
          startTime: LessThanOrEqual(startOfDay),
          endTime: MoreThanOrEqual(endOfDay),
        },
      ],
      order: {
        startTime: 'ASC',
      },
    });

    return this.sortEvents(events);
  }

  async findByWeek(date: string): Promise<Event[]> {
    const targetDate = new Date(date);
    
    // Find the Saturday (first day of week) of the week containing this date
    const dayOfWeek = targetDate.getDay();
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    
    const saturday = new Date(targetDate);
    saturday.setDate(targetDate.getDate() + diff);
    saturday.setHours(0, 0, 0, 0);
    
    const friday = new Date(saturday);
    friday.setDate(saturday.getDate() + 6);
    friday.setHours(23, 59, 59, 999);

    const events = await this.eventRepository.find({
      where: [
        {
          startTime: Between(saturday, friday),
        },
        {
          endTime: Between(saturday, friday),
        },
        {
          startTime: LessThanOrEqual(saturday),
          endTime: MoreThanOrEqual(friday),
        },
      ],
      order: {
        startTime: 'ASC',
      },
    });

    return this.sortEvents(events);
  }

  async findByMonth(date: string): Promise<Event[]> {
    const targetDate = new Date(date);
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth();

    const startOfMonth = new Date(year, month, 1, 0, 0, 0, 0);
    const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const events = await this.eventRepository.find({
      where: [
        {
          startTime: Between(startOfMonth, endOfMonth),
        },
        {
          endTime: Between(startOfMonth, endOfMonth),
        },
        {
          startTime: LessThanOrEqual(startOfMonth),
          endTime: MoreThanOrEqual(endOfMonth),
        },
      ],
      order: {
        startTime: 'ASC',
      },
    });

    return this.sortEvents(events);
  }

  async findConflictsForDate(date: string): Promise<Event[]> {
    const events = await this.findByDate(date);
    const conflictingEvents: Event[] = [];

    for (let i = 0; i < events.length; i++) {
      const conflicts = await this.findConflictingEvents(events[i]);
      if (conflicts.length > 0) {
        const eventWithConflict = { ...events[i] };
        eventWithConflict.hasConflict = true;
        eventWithConflict.conflictingEvents = conflicts;
        conflictingEvents.push(eventWithConflict);
      }
    }

    return conflictingEvents;
  }


  async search(keyword: string): Promise<Event[]> {
    const events = await this.eventRepository.find({
      where: [
        { title: ILike(`%${keyword}%`) },
        { description: ILike(`%${keyword}%`) },
      ],
      order: {
        startTime: 'ASC',
      },
    });

    return this.sortEvents(events);
  }

  async update(id: string, updateEventDto: UpdateEventDto): Promise<Event> {
    const event = await this.eventRepository.findOne({ where: { id } });
    
    if (!event) {
      throw new NotFoundException(`Event with ID ${id} not found.`);
    }

    Object.assign(event, updateEventDto);
    return this.eventRepository.save(event);
  }

 async delete(id: string): Promise<void> {
    const result = await this.eventRepository.softDelete(id);
    
    if (result.affected === 0) {
      throw new NotFoundException(`Event with ID ${id} not found.`);
    }
  }

  async deleteByStartTime(startTime: string): Promise<number> {
    const targetTime = new Date(startTime);
    
    const events = await this.eventRepository.find({
      where: {
        startTime: targetTime,
      },
    });
    console.log(events);

    if (events.length === 0) {
      throw new NotFoundException('No events found with the specified start time.');
    }

    await this.eventRepository.softRemove(events);
    return events.length;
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

  // Sort events by date
  private sortEvents(events: Event[]): Event[] {
    return events.sort((a, b) => {
      const dateCompare = a.startTime.getTime() - b.startTime.getTime();
      if (dateCompare !== 0) return dateCompare;
      return a.startTime.getTime() - b.startTime.getTime();
    });
  }

}