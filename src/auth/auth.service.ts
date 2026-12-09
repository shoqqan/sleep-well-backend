import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import { STARTER_SKY_ITEM_SLUG } from '../shop/shop.constants.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';
import { LoginDto, RegisterDto } from './dto/register.dto.js';

export interface JwtPayload {
  sub: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true },
    });
    if (existing) throw new ConflictException('Email is already registered');

    const passwordHash = await argon2.hash(dto.password);
    // Every new user owns all free sky items; the starter one is active.
    const freeItems = await this.prisma.skyItem.findMany({
      where: { price: 0 },
    });
    const starter = freeItems.find((i) => i.slug === STARTER_SKY_ITEM_SLUG);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        name: dto.name,
        timezone: dto.timezone,
        activeSkyItemId: starter?.id,
        ownedItems: {
          create: freeItems.map((item) => ({ skyItemId: item.id })),
        },
      },
      include: { activeSkyItem: true },
    });

    return {
      access_token: await this.sign(user.id),
      user: await this.users.present(user),
    };
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { activeSkyItem: true },
    });
    const valid =
      user !== null && (await argon2.verify(user.passwordHash, dto.password));
    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      access_token: await this.sign(user.id),
      user: await this.users.present(user),
    };
  }

  private sign(userId: string): Promise<string> {
    const payload: JwtPayload = { sub: userId };
    return this.jwt.signAsync(payload);
  }
}
