import { ApiProperty } from '@nestjs/swagger';
import { SkyItemSummaryDto } from '../../common/presenters/sky-item.presenter.js';

export class ShopItemDto extends SkyItemSummaryDto {
  @ApiProperty({ example: 'Grows on your sky after a good night.' })
  description: string;

  @ApiProperty({ example: 1500 })
  price: number;

  @ApiProperty({ description: 'The user already owns this item' })
  owned: boolean;

  @ApiProperty({ description: 'This item is what grows on the sky tonight' })
  active: boolean;
}

export class ShopResponseDto {
  @ApiProperty({ example: 4200, description: 'Current coin balance' })
  coins: number;

  @ApiProperty({ type: [ShopItemDto] })
  items: ShopItemDto[];
}
