import { ApiProperty } from '@nestjs/swagger';
import { MeResponseDto } from '../../users/dto/me-response.dto.js';

export class AuthResponseDto {
  @ApiProperty({
    description: 'JWT to send as `Authorization: Bearer <token>`',
  })
  access_token: string;

  @ApiProperty({ type: MeResponseDto })
  user: MeResponseDto;
}
