import { Module } from '@nestjs/common';
import { SleepModule } from '../sleep/sleep.module.js';
import { SkyController } from './sky.controller.js';
import { SkyService } from './sky.service.js';

@Module({
  imports: [SleepModule],
  controllers: [SkyController],
  providers: [SkyService],
})
export class SkyModule {}
