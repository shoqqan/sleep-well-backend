import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';
import {
  CurrentSleepDto,
  FinishSleepResponseDto,
  SleepSessionDto,
} from './dto/sleep-session.dto.js';
import { SleepService } from './sleep.service.js';

@ApiTags('sleep')
@ApiBearerAuth()
@Controller('sleep')
export class SleepController {
  constructor(private readonly sleep: SleepService) {}

  @Get('current')
  @ApiOkResponse({ type: CurrentSleepDto })
  current(@CurrentUser() user: AuthUser): Promise<CurrentSleepDto> {
    return this.sleep.current(user.id);
  }

  @Post('start')
  @ApiCreatedResponse({ type: SleepSessionDto })
  @ApiConflictResponse({ description: 'A sleep session is already running' })
  start(@CurrentUser() user: AuthUser): Promise<SleepSessionDto> {
    return this.sleep.start(user.id);
  }

  @Post(':id/finish')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: FinishSleepResponseDto })
  @ApiConflictResponse({ description: 'Sleep session already finished' })
  finish(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FinishSleepResponseDto> {
    return this.sleep.finish(user.id, id);
  }
}
