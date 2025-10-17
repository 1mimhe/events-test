import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { CreateEventDto } from './dto/create-event.dto';
import { EventsService } from './events.service';
import { ApiOperation } from '@nestjs/swagger';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @ApiOperation({
    summary: 'Create a new event',
    description: 'It returns conflicts if exists.'
  })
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

  @ApiOperation({
    summary: 'Get all events'
  })
  @Get()
  async findAll() {
    const events = await this.eventsService.findAll();
    return {
      success: true,
      count: events.length,
      data: events,
    };
  }
}
