import { Global, Module } from '@nestjs/common';
import { AssetUrlService } from './assets/asset-url.service.js';
import { SkyItemPresenter } from './presenters/sky-item.presenter.js';

@Global()
@Module({
  providers: [AssetUrlService, SkyItemPresenter],
  exports: [AssetUrlService, SkyItemPresenter],
})
export class CommonModule {}
