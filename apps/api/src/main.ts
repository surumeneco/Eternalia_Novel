import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { constants } from 'node:buffer';
import type { IncomingMessage } from 'node:http';
import { UnauthorizedException } from '@nestjs/common';
import { DiscordAuthService } from './discord-auth.service';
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
  // Authenticate author writes before buffering potentially long manuscripts.
  // Other requests keep Nest's normal request parser and size protections.
  const auth=app.get(DiscordAuthService);
  const authorized=new WeakSet<IncomingMessage>();
  app.use('/api/admin', async (req:IncomingMessage, _res:unknown, next:(error?:unknown)=>void)=>{
    if (!['POST','PATCH','PUT','DELETE'].includes(req.method??''))return next();
    // Normal JSON still uses the default parser and the route guard. Its
    // syntax errors are reported before authentication just as on other routes.
    if (!req.headers['content-encoding'] && Number(req.headers['content-length'])<=100*1024)return next();
    try {
      if(!await auth.isAuthor(req.headers))throw new UnauthorizedException('作者認証が必要です。');
      auth.assertWriteOrigin(req.headers);
      authorized.add(req);
      next();
    } catch(error) {next(error);}
  });
  app.useBodyParser('json',{type:(req:IncomingMessage)=>authorized.has(req),limit:constants.MAX_STRING_LENGTH});
  app.useBodyParser('json');
  await app.listen(Number(process.env.API_PORT ?? 3001), '127.0.0.1');
}
bootstrap().catch((error: unknown) => {
  console.error('API startup failed', error);
  process.exitCode = 1;
});
