import { Injectable } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import type { SkyItem } from '../../generated/prisma/client.js';
import { AssetUrlService } from '../assets/asset-url.service.js';

export class SkyItemSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'crescent-moon' })
  slug: string;

  @ApiProperty({ example: 'Crescent Moon' })
  name: string;

  @ApiProperty({
    example: 'https://api.example.com/static/sky/crescent-moon.png',
  })
  image_url: string;
}

@Injectable()
export class SkyItemPresenter {
  constructor(private readonly assets: AssetUrlService) {}

  summary(item: SkyItem): SkyItemSummaryDto {
    return {
      id: item.id,
      slug: item.slug,
      name: item.name,
      image_url: this.assets.url(item.imagePath),
    };
  }
}
