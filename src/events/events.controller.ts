import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CreateEventDto } from './dto/create-event.dto';
import { EventsService } from './events.service';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createEventDto: CreateEventDto) {
    const event = await this.eventsService.create(createEventDto);
    return {
      success: true,
      message: event.hasConflict 
        ? 'Event created but has conflicts with existing events.'
        : 'Event created successfully.',
      data: event,
    };
  }
}
