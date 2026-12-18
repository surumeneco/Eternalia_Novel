import {
  Controller, Get, HttpException, Post, Req, Res, UnauthorizedException,
} from '@nestjs/common';
import { DiscordAuthService } from './discord-auth.service';

type HttpRequest = {
  headers: { cookie?: string; origin?: string; 'content-type'?: string };
  query: Record<string, unknown>;
};
type HttpResponse = {
  getHeader(name: string): string | number | string[] | undefined;
  setHeader(name: string, value: string | string[]): void;
  redirect(url: string): void;
};

type AuthStage = 'start' | 'callback';
type AuthReason = 'success' | 'unavailable' | 'cancelled' | 'invalid' | 'denied' | 'provider' | 'failed';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: DiscordAuthService) {}

  @Get('me')
  async me(@Req() request: HttpRequest) {
    return {
      configured: this.auth.configured,
      authenticated: await this.auth.isAuthor(request.headers),
    };
  }

  private preventAuthResponseCaching(response: HttpResponse) {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Referrer-Policy', 'no-referrer');
  }

  private auditAttempt(response: HttpResponse, stage: AuthStage, reason: AuthReason) {
    // Correlate only with the server-owned response ID. Log fixed application
    // outcomes, never request/query/cookie contents, provider responses or IDs.
    console.info(JSON.stringify({
      event: 'auth.attempt', stage, outcome: reason === 'success' ? 'success' : 'failure',
      reason, at: new Date().toISOString(), requestId: response.getHeader('X-Request-Id'),
    }));
  }

  private failure(response: HttpResponse, stage: AuthStage, error: unknown, query?: Record<string, unknown>) {
    // Only fixed application-owned reason codes leave the API. Never forward
    // exception messages, provider descriptions, state, code or return URLs.
    const status = error instanceof HttpException ? error.getStatus() : null;
    const reason = !this.auth.configured ? 'unavailable'
      : status === 401 && query?.error === 'access_denied' && !query.code ? 'cancelled'
      : status === 401 ? 'invalid'
      : status === 403 ? 'denied'
      : status === 502 ? 'provider'
      : 'failed';
    this.auditAttempt(response, stage, reason);
    response.redirect('/login?failure=' + reason);
  }

  @Get('discord')
  async login(@Res() response: HttpResponse) {
    this.preventAuthResponseCaching(response);
    try {
      const { redirect, setCookie } = await this.auth.start();
      response.setHeader('Set-Cookie', setCookie);
      response.redirect(redirect);
    } catch (error: unknown) {
      this.failure(response, 'start', error);
    }
  }

  @Get('discord/callback')
  async callback(@Req() request: HttpRequest, @Res() response: HttpResponse) {
    this.preventAuthResponseCaching(response);
    try {
      // Preserve the state/PKCE/allowlist checks and one-time redemption.
      const { setCookie } = await this.auth.complete(request.headers, request.query);
      response.setHeader('Set-Cookie', [this.auth.clearOAuthCookie(), setCookie]);
      this.auditAttempt(response, 'callback', 'success');
      response.redirect((process.env.APP_ORIGIN || '') + '/admin');
    } catch (error: unknown) {
      // Clear only the failed OAuth attempt; an existing author session is untouched.
      response.setHeader('Set-Cookie', this.auth.clearOAuthCookie());
      this.failure(response, 'callback', error, request.query);
    }
  }

  @Post('logout')
  async logout(@Req() request: HttpRequest, @Res({ passthrough: true }) response: HttpResponse) {
    if (!await this.auth.isAuthor(request.headers)) throw new UnauthorizedException();
    this.auth.assertWriteOrigin(request.headers);
    await this.auth.logout(request.headers);
    response.setHeader('Set-Cookie', this.auth.clearSessionCookie());
    return { ok: true };
  }
}
