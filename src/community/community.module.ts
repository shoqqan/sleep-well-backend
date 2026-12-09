import { Module } from '@nestjs/common';
import { CommunityController } from './community.controller.js';

@Module({ controllers: [CommunityController] })
export class CommunityModule {}
