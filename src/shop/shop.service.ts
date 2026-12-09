import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { SkyItem } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SkyItemPresenter } from '../common/presenters/sky-item.presenter.js';
import { ShopItemDto, ShopResponseDto } from './dto/shop-item.dto.js';

@Injectable()
export class ShopService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly skyItems: SkyItemPresenter,
  ) {}

  async list(userId: string): Promise<ShopResponseDto> {
    const [user, items] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: {
          coins: true,
          activeSkyItemId: true,
          ownedItems: { select: { skyItemId: true } },
        },
      }),
      this.prisma.skyItem.findMany({ orderBy: { sortOrder: 'asc' } }),
    ]);

    const owned = new Set(user.ownedItems.map((o) => o.skyItemId));
    return {
      coins: user.coins,
      items: items.map((item) =>
        this.present(
          item,
          owned.has(item.id),
          item.id === user.activeSkyItemId,
        ),
      ),
    };
  }

  async purchase(userId: string, itemId: string): Promise<ShopResponseDto> {
    const item = await this.findItem(itemId);

    await this.prisma.$transaction(async (tx) => {
      const alreadyOwned = await tx.userSkyItem.findUnique({
        where: { userId_skyItemId: { userId, skyItemId: item.id } },
      });
      if (alreadyOwned) throw new ConflictException('Item is already owned');

      // Conditional update: only succeeds if the balance is high enough,
      // so two parallel purchases can never overspend.
      const charged = await tx.user.updateMany({
        where: { id: userId, coins: { gte: item.price } },
        data: { coins: { decrement: item.price } },
      });
      if (charged.count === 0) {
        throw new BadRequestException('Not enough coins');
      }

      await tx.userSkyItem.create({ data: { userId, skyItemId: item.id } });
    });

    return this.list(userId);
  }

  async activate(userId: string, itemId: string): Promise<ShopResponseDto> {
    const item = await this.findItem(itemId);
    const owned = await this.prisma.userSkyItem.findUnique({
      where: { userId_skyItemId: { userId, skyItemId: item.id } },
    });
    if (!owned) throw new ForbiddenException('Buy this item first');

    await this.prisma.user.update({
      where: { id: userId },
      data: { activeSkyItemId: item.id },
    });
    return this.list(userId);
  }

  private async findItem(itemId: string): Promise<SkyItem> {
    const item = await this.prisma.skyItem.findUnique({
      where: { id: itemId },
    });
    if (!item) throw new NotFoundException('Sky item not found');
    return item;
  }

  private present(item: SkyItem, owned: boolean, active: boolean): ShopItemDto {
    return {
      ...this.skyItems.summary(item),
      description: item.description,
      price: item.price,
      owned,
      active,
    };
  }
}
