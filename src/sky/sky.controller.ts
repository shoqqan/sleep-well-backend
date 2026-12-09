import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';
import {
  SkyNightDetailDto,
  SkyQueryDto,
  SkyResponseDto,
} from './dto/sky.dto.js';
import { SkyService } from './sky.service.js';

@ApiTags('sky')
@ApiBearerAuth()
@Controller('sky')
export class SkyController {
  constructor(private readonly sky: SkyService) {}

  @Get()
  @ApiOkResponse({ type: SkyResponseDto })
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: SkyQueryDto,
  ): Promise<SkyResponseDto> {
    return this.sky.list(user.id, query);
  }

  @Get('nights/:id')
  @ApiOkResponse({ type: SkyNightDetailDto })
  @ApiNotFoundResponse({ description: 'Night not found' })
  night(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SkyNightDetailDto> {
    return this.sky.night(user.id, id);
  }
}
