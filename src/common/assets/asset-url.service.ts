import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** Turns stored asset paths (/static/...) into absolute URLs for clients. */
@Injectable()
export class AssetUrlService {
  private readonly baseUrl: string;

  constructor(config: ConfigService) {
    this.baseUrl = config
      .getOrThrow<string>('PUBLIC_BASE_URL')
      .replace(/\/+$/, '');
  }

  url(path: string): string {
    return `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }
}
