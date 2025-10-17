import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { CreateEventDto } from './dto/create-event.dto';
import { EventsService } from './events.service';
import { ApiOperation } from '@nestjs/swagger';
import { QueryDateDto } from './dto/query-date.dto';
import { SearchEventDto } from './dto/search-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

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
    summary: 'Update an event',
    description: 'It just updates title/description.'
  })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: string,
    @Body() updateEventDto: UpdateEventDto,
  ) {
    const event = await this.eventsService.update(id, updateEventDto);
    return {
      success: true,
      message: 'Event updated successfully.',
      data: event,
    };
  }

  @ApiOperation({
    summary: 'Delete an event by ID',
  })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async delete(@Param('id') id: string) {
    await this.eventsService.delete(id);
    return {
      success: true,
      message: 'Event deleted successfully.',
    };
  }

    @ApiOperation({
    summary: 'Delete multiple events by start time',
  })
  @Delete()
  @HttpCode(HttpStatus.OK)
  async deleteByStartTime(@Query('startTime') startTime: string) {
    const count = await this.eventsService.deleteByStartTime(startTime);
    return {
      success: true,
      message: `${count} event(s) deleted successfully.`,
      deletedCount: count,
    };
  }

  @ApiOperation({
    summary: 'Get events for a specific day'
  })
  @Get('list')
  async findByDate(@Query() queryDateDto: QueryDateDto) {
    const events = await this.eventsService.findByDate(queryDateDto.date);
    return {
      success: true,
      count: events.length,
      data: events,
    };
  }

  @ApiOperation({
    summary: 'Get events for a week containing the given date'
  })
  @Get('week')
  async findByWeek(@Query() queryDateDto: QueryDateDto) {
    const events = await this.eventsService.findByWeek(queryDateDto.date);
    return {
      success: true,
      count: events.length,
      data: events,
    };
  }

  @ApiOperation({
    summary: 'Get events for a month'
  })
  @Get('month')
  async findByMonth(@Query() queryDateDto: QueryDateDto) {
    const events = await this.eventsService.findByMonth(queryDateDto.date);
    return {
      success: true,
      count: events.length,
      data: events,
    };
  }

  @ApiOperation({
    summary: 'Search events by keyword'
  })
  @Get('search')
  async search(@Query() searchEventDto: SearchEventDto) {
    const events = await this.eventsService.search(searchEventDto.keyword);
    return {
      success: true,
      count: events.length,
      data: events,
    };
  }

  @ApiOperation({
    summary: 'Get conflicting events for a specific date'
  })
  @Get('conflicts')
  async findConflicts(@Query() queryDateDto: QueryDateDto) {
    const conflicts = await this.eventsService.findConflictsForDate(
      queryDateDto.date,
    );
    return {
      success: true,
      count: conflicts.length,
      data: conflicts,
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
