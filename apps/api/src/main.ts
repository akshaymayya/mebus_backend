
import { NestFactory } from '@nestjs/core';
import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({
  path: path.resolve(process.cwd(), '../../.env'),
});

async function bootstrap() {
  const { AppModule } = await import('./app.module.js');

  const app = await NestFactory.create(AppModule);

  await app.listen(process.env.PORT ?? 3001);
}

await bootstrap();
