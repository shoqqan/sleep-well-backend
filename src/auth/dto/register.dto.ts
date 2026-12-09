import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, Length } from 'class-validator';
import { IsTimeZone } from '../../common/validators/is-time-zone.validator.js';

const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class RegisterDto {
  @ApiProperty({ example: 'kamila@example.com' })
  @Transform(normalizeEmail)
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'sleepwell123', minLength: 8 })
  @IsString()
  @Length(8, 72)
  password: string;

  @ApiProperty({ example: 'Kamila' })
  @IsString()
  @Length(1, 50)
  name: string;

  @ApiPropertyOptional({ example: 'Asia/Almaty' })
  @IsOptional()
  @IsTimeZone()
  timezone?: string;
}

export class LoginDto {
  @ApiProperty({ example: 'kamila@example.com' })
  @Transform(normalizeEmail)
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'sleepwell123' })
  @IsString()
  @Length(1, 72)
  password: string;
}
