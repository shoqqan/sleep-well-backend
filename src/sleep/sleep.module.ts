import { Module } from '@nestjs/common';
import { SleepController } from './sleep.controller.js';
import { SleepService } from './sleep.service.js';
import { SleepSessionPresenter } from './sleep-session.presenter.js';

@Module({
  controllers: [SleepController],
  providers: [SleepService, SleepSessionPresenter],
  exports: [SleepSessionPresenter],
})
export class SleepModule {}
