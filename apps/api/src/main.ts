import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');
  app.disable('x-powered-by');
  app.use((_request: unknown, response: { setHeader(name: string, value: string): void }, next: () => void) => {
    // Never trust/reflect client-provided correlation IDs. Each request gets
    // a fresh server-owned value, including denied and unknown API routes.
    response.setHeader('X-Request-Id', randomUUID());
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  // Keep diagnostics/cache protection ahead of parsing, including malformed JSON
  // and oversized payloads rejected before guards/controllers execute.
  // The transport ceiling must accommodate legal structured details and both
  // chapter representations, including JSON escaping and multibyte text.
  // Domain-specific field and item limits remain enforced by the controllers/contracts.
  app.useBodyParser('json', { limit: 8 * 1024 * 1024 });
  await app.listen(Number(process.env.API_PORT ?? 3001), '127.0.0.1');
}
bootstrap().catch((error: unknown) => {
  console.error('API startup failed', error);
  process.exitCode = 1;
});
