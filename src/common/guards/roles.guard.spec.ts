import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard.js';
import { Role } from '@/modules/user/enum/role.enum.js';

const createContext = (user?: { role: Role }): ExecutionContext =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
    getHandler: vi.fn(),
    getClass: vi.fn(),
  }) as unknown as ExecutionContext;

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = {
      get: vi.fn(),
    } as unknown as Reflector;

    guard = new RolesGuard(reflector);
  });

  it('allows access when user role matches required roles', () => {
    (reflector.get as ReturnType<typeof vi.fn>).mockReturnValue([
      Role.User,
      Role.Company_HR,
    ]);

    const context = createContext({ role: Role.User });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('allows access when @Roles decorator is not used', () => {
    (reflector.get as ReturnType<typeof vi.fn>).mockReturnValue(undefined);

    const context = createContext({ role: Role.User });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('denies access when user role does not match required roles', () => {
    (reflector.get as ReturnType<typeof vi.fn>).mockReturnValue([
      Role.Company_HR,
    ]);

    const context = createContext({ role: Role.User });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('throws UnauthorizedException when user is not authenticated', () => {
    (reflector.get as ReturnType<typeof vi.fn>).mockReturnValue([Role.User]);

    const context = createContext(undefined);

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });
});
