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
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { AuthUser } from '../common/decorators/current-user.decorator.js';
import { ShopResponseDto } from './dto/shop-item.dto.js';
import { ShopService } from './shop.service.js';

@ApiTags('shop')
@ApiBearerAuth()
@Controller('shop/items')
export class ShopController {
  constructor(private readonly shop: ShopService) {}

  @Get()
  @ApiOkResponse({ type: ShopResponseDto })
  list(@CurrentUser() user: AuthUser): Promise<ShopResponseDto> {
    return this.shop.list(user.id);
  }

  @Post(':id/purchase')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: ShopResponseDto })
  @ApiBadRequestResponse({ description: 'Not enough coins' })
  @ApiConflictResponse({ description: 'Item is already owned' })
  purchase(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ShopResponseDto> {
    return this.shop.purchase(user.id, id);
  }

  @Post(':id/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: ShopResponseDto })
  @ApiForbiddenResponse({ description: 'Item is not owned' })
  activate(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ShopResponseDto> {
    return this.shop.activate(user.id, id);
  }
}
