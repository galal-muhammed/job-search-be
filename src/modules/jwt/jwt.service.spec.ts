import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { JwtService as NestJwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import { Types } from 'mongoose';
import { JwtService } from './jwt.service.js';
import { IUser } from '@/modules/user/interfaces/user.interface.js';
import { Role } from '@/modules/user/enum/role.enum.js';
import { Status } from '@/modules/user/enum/status.enum.js';

const createUser = (): IUser => ({
  _id: new Types.ObjectId(),
  firstName: 'John',
  lastName: 'Doe',
  userName: 'johndoe',
  email: 'john@example.com',
  password: 'hashed-password',
  DOB: new Date('1990-01-01'),
  mobileNumber: '+1234567890',
  role: Role.User,
  status: Status.Online,
});

describe('JwtService', () => {
  let jwtService: JwtService;
  let nestJwtService: NestJwtService;
  let configService: ConfigService;
  let signMock: ReturnType<typeof vi.fn>;
  let verifyMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    configService = {
      get: vi.fn((key: string) => {
        if (key === 'JWT_ACCESS_SECRET') return 'access-secret';
        if (key === 'JWT_REFRESH_SECRET') return 'refresh-secret';
        if (key === 'NODE_ENV') return 'development';
        return null;
      }),
    } as unknown as ConfigService;

    signMock = vi.fn((payload) => `signed-${JSON.stringify(payload)}`);
    verifyMock = vi.fn();

    nestJwtService = {
      sign: signMock,
      verify: verifyMock,
    } as unknown as NestJwtService;

    jwtService = new JwtService(nestJwtService, configService);
  });

  describe('construction', () => {
    it('throws when JWT secrets are missing', () => {
      const badConfig = {
        get: vi.fn(() => null),
      } as unknown as ConfigService;

      expect(() => new JwtService(nestJwtService, badConfig)).toThrow(
        'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be configured',
      );
    });
  });

  describe('generateAccessToken', () => {
    it('signs an access token with the access secret and type: access', () => {
      const user = createUser();
      jwtService.generateAccessToken(user);

      expect(signMock).toHaveBeenCalledWith(
        expect.objectContaining({
          sub: user._id.toString(),
          email: user.email,
          role: user.role,
          type: 'access',
        }),
        { secret: 'access-secret', expiresIn: '15m' },
      );
    });
  });

  describe('generateRefreshToken', () => {
    it('signs a refresh token with the refresh secret, type: refresh, and a jti', () => {
      const user = createUser();
      const result = jwtService.generateRefreshToken(user);

      expect(signMock).toHaveBeenCalledWith(
        expect.objectContaining({
          sub: user._id.toString(),
          jti: expect.any(String),
          type: 'refresh',
        }),
        { secret: 'refresh-secret', expiresIn: '7d' },
      );
      expect(result.jti).toBeDefined();
      expect(result.token).toBeDefined();
    });
  });

  describe('verifyAccessToken', () => {
    it('returns payload for a valid access token', () => {
      const payload = {
        sub: 'user-id',
        email: 'john@example.com',
        role: Role.User,
        type: 'access' as const,
      };
      verifyMock.mockReturnValue(payload);

      expect(jwtService.verifyAccessToken('token')).toEqual(payload);
      expect(verifyMock).toHaveBeenCalledWith('token', {
        secret: 'access-secret',
      });
    });

    it('rejects a refresh token passed as access token', () => {
      const payload = {
        sub: 'user-id',
        jti: 'jti-value',
        type: 'refresh' as const,
      };
      verifyMock.mockReturnValue(payload);

      expect(() => jwtService.verifyAccessToken('token')).toThrow(
        UnauthorizedException,
      );
    });

    it('rejects an invalid or expired token', () => {
      verifyMock.mockImplementation(() => {
        throw new Error('invalid');
      });

      expect(() => jwtService.verifyAccessToken('token')).toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('verifyRefreshToken', () => {
    it('returns payload for a valid refresh token', () => {
      const payload = {
        sub: 'user-id',
        jti: 'jti-value',
        type: 'refresh' as const,
      };
      verifyMock.mockReturnValue(payload);

      expect(jwtService.verifyRefreshToken('token')).toEqual(payload);
      expect(verifyMock).toHaveBeenCalledWith('token', {
        secret: 'refresh-secret',
      });
    });

    it('rejects an access token passed as refresh token', () => {
      const payload = {
        sub: 'user-id',
        email: 'john@example.com',
        role: Role.User,
        type: 'access' as const,
      };
      verifyMock.mockReturnValue(payload);

      expect(() => jwtService.verifyRefreshToken('token')).toThrow(
        UnauthorizedException,
      );
    });

    it('rejects an invalid or expired token', () => {
      verifyMock.mockImplementation(() => {
        throw new Error('invalid');
      });

      expect(() => jwtService.verifyRefreshToken('token')).toThrow(
        UnauthorizedException,
      );
    });
  });
});
