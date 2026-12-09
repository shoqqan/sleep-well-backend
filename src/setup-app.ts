import { ValidationPipe } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from '@fastify/helmet';
import { join } from 'node:path';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';

/** Shared by main.ts and the e2e tests so both run the same pipeline. */
export async function setupApp(app: NestFastifyApplication): Promise<void> {
  await app.register(helmet, {
    // Swagger UI needs inline styles/scripts.
    contentSecurityPolicy: {
      directives: {
        defaultSrc: [`'self'`],
        styleSrc: [`'self'`, `'unsafe-inline'`],
        imgSrc: [`'self'`, 'data:', 'validator.swagger.io'],
        scriptSrc: [`'self'`, `https: 'unsafe-inline'`],
      },
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });

  app.useStaticAssets({
    root: join(import.meta.dirname, '..', 'static'),
    prefix: '/static/',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();

  const config = new DocumentBuilder()
    .setTitle('SleepWell API')
    .setDescription(
      'Backend for the SleepWell iOS app: sleep tracking, rewards, streaks, night sky and shop. ' +
        'All JSON uses snake_case. Errors are `{ status, message }`.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'docs/openapi.json',
  });
}
