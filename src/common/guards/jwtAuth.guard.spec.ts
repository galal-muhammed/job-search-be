import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from './jwtAuth.guard.js';
import { JwtService } from '@/modules/jwt/jwt.service.js';
import { Role } from '@/modules/user/enum/role.enum.js';

const createContext = (cookies: Record<string, string>): ExecutionContext =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ cookies }),
      getResponse: vi.fn(),
    }),
    getHandler: vi.fn(),
    getClass: vi.fn(),
  }) as unknown as ExecutionContext;

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtService: JwtService;

  beforeEach(() => {
    jwtService = {
      verifyAccessToken: vi.fn(),
    } as unknown as JwtService;

    guard = new JwtAuthGuard(jwtService);
  });

  it('allows access when a valid access token is provided', async () => {
    const payload = {
      sub: 'user-id',
      email: 'john@example.com',
      role: Role.User,
      type: 'access' as const,
    };
    (jwtService.verifyAccessToken as ReturnType<typeof vi.fn>).mockReturnValue(
      payload,
    );

    const request = { cookies: { accessToken: 'valid-access-token' } };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(request.user).toEqual(payload);
  });

  it('rejects when access token cookie is missing', async () => {
    const context = createContext({});

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects when a refresh token is used as access token', async () => {
    (jwtService.verifyAccessToken as ReturnType<typeof vi.fn>).mockImplementation(
      () => {
        throw new UnauthorizedException('Invalid access token');
      },
    );

    const context = createContext({ accessToken: 'refresh-token' });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects when token verification throws', async () => {
    (jwtService.verifyAccessToken as ReturnType<typeof vi.fn>).mockImplementation(
      () => {
        throw new Error('expired');
      },
    );

    const context = createContext({ accessToken: 'expired-token' });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
