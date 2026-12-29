import 'dotenv/config';
import { RequestMethod } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { getEnvConfig, validateProductionEnv } from './config/env.config.js';

async function bootstrap() {
  validateProductionEnv();
  const config = getEnvConfig();

  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();

  app.enableCors({
    origin: config.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Client-App'],
  });

  app.setGlobalPrefix('api', {
    exclude: [
      { path: '/', method: RequestMethod.GET },
      { path: 'users', method: RequestMethod.ALL },
      { path: 'users/*path', method: RequestMethod.ALL },
    ],
  });

  await app.listen(config.port);
}
await bootstrap();
