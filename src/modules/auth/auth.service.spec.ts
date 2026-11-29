import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Test } from '@nestjs/testing';
import {
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Types } from 'mongoose';
import { AuthService } from './auth.service.js';
import { User } from '../user/schema/user.schema.js';
import { RefreshToken } from './schema/refresh-token.schema.js';
import { JwtService } from '@/modules/jwt/jwt.service.js';
import { EmailService } from '@/shared/services/email.service.js';
import { Role } from '@/modules/user/enum/role.enum.js';
import { Status } from '@/modules/user/enum/status.enum.js';
import { IUser } from '@/modules/user/interfaces/user.interface.js';

vi.mock('@/common/utils/bycrpt.util.js', () => ({
  hashPass: vi.fn(async (password: string) => `hashed-${password}`),
  comparePass: vi.fn(async () => true),
}));

const createUser = (overrides: Partial<IUser> = {}): IUser =>
  ({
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
    save: vi.fn(),
    ...overrides,
  }) as IUser;

describe('AuthService', () => {
  let authService: AuthService;
  let userModel: any;
  let refreshTokenModel: any;
  let jwtService: any;
  let emailService: any;
  let cacheManager: any;

  beforeEach(async () => {
    userModel = {
      findOne: vi.fn(),
      findById: vi.fn(),
      findByIdAndUpdate: vi.fn(),
      create: vi.fn(),
    };

    refreshTokenModel = {
      findOneAndDelete: vi.fn(),
      deleteOne: vi.fn(),
      deleteMany: vi.fn(),
      create: vi.fn(),
    };

    jwtService = {
      generateAccessToken: vi.fn(() => 'access-token'),
      generateRefreshToken: vi.fn(() => ({
        token: 'refresh-token',
        jti: 'new-jti',
      })),
      verifyRefreshToken: vi.fn(),
    };

    emailService = {
      sendOtpEmail: vi.fn(),
    };

    cacheManager = {
      get: vi.fn(),
      set: vi.fn(),
      del: vi.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getModelToken(User.name), useValue: userModel },
        {
          provide: getModelToken(RefreshToken.name),
          useValue: refreshTokenModel,
        },
        { provide: JwtService, useValue: jwtService },
        { provide: EmailService, useValue: emailService },
        { provide: CACHE_MANAGER, useValue: cacheManager },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
  });

  describe('refreshTokens', () => {
    it('rotates a valid refresh token and issues new tokens', async () => {
      const user = createUser();
      jwtService.verifyRefreshToken.mockReturnValue({
        sub: user._id.toString(),
        jti: 'old-jti',
      });
      refreshTokenModel.findOneAndDelete.mockResolvedValue({ jti: 'old-jti' });
      userModel.findById.mockResolvedValue(user);

      const result = await authService.refreshTokens('old-refresh-token');

      expect(jwtService.verifyRefreshToken).toHaveBeenCalledWith(
        'old-refresh-token',
      );
      expect(refreshTokenModel.findOneAndDelete).toHaveBeenCalledWith({
        jti: 'old-jti',
      });
      expect(jwtService.generateAccessToken).toHaveBeenCalledWith(user);
      expect(jwtService.generateRefreshToken).toHaveBeenCalledWith(user);
      expect(refreshTokenModel.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: user._id.toString(),
          jti: 'new-jti',
        }),
      );
      expect(result).toEqual({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });
    });

    it('detects reuse and revokes all user tokens when jti is missing', async () => {
      const userId = new Types.ObjectId().toString();
      jwtService.verifyRefreshToken.mockReturnValue({
        sub: userId,
        jti: 'used-jti',
      });
      refreshTokenModel.findOneAndDelete.mockResolvedValue(null);

      await expect(authService.refreshTokens('used-token')).rejects.toThrow(
        UnauthorizedException,
      );

      expect(refreshTokenModel.deleteMany).toHaveBeenCalledWith({ userId });
    });

    it('throws when user no longer exists', async () => {
      jwtService.verifyRefreshToken.mockReturnValue({
        sub: new Types.ObjectId().toString(),
        jti: 'old-jti',
      });
      refreshTokenModel.findOneAndDelete.mockResolvedValue({ jti: 'old-jti' });
      userModel.findById.mockResolvedValue(null);

      await expect(authService.refreshTokens('token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('logout', () => {
    it('deletes the refresh token by jti', async () => {
      jwtService.verifyRefreshToken.mockReturnValue({
        sub: 'user-id',
        jti: 'jti-value',
      });

      await authService.logout('token');

      expect(refreshTokenModel.deleteOne).toHaveBeenCalledWith({
        jti: 'jti-value',
      });
    });

    it('ignores invalid refresh tokens', async () => {
      jwtService.verifyRefreshToken.mockImplementation(() => {
        throw new Error('invalid');
      });

      await expect(authService.logout('token')).resolves.toBeUndefined();
    });
  });

  describe('updatePassword', () => {
    it('updates password and revokes all refresh tokens', async () => {
      const user = createUser();
      userModel.findById.mockReturnValue({
        select: vi.fn().mockResolvedValue(user),
      });

      await authService.updatePassword(user._id.toString(), {
        oldPassword: 'old',
        newPassword: 'NewPass123!',
      });

      expect(refreshTokenModel.deleteMany).toHaveBeenCalledWith({
        userId: user._id.toString(),
      });
    });
  });

  describe('resetPassword', () => {
    it('resets password and revokes all refresh tokens', async () => {
      const user = createUser();
      userModel.findOne.mockResolvedValue(user);

      await authService.resetPassword({
        email: user.email,
        password: 'NewPass123!',
      });

      expect(refreshTokenModel.deleteMany).toHaveBeenCalledWith({
        userId: user._id.toString(),
      });
      expect(cacheManager.del).toHaveBeenCalledWith(
        `otp-verified-${user.email}`,
      );
    });
  });

  describe('forgotPassword', () => {
    it('sends OTP and clears previous attempt counter', async () => {
      const user = createUser();
      userModel.findOne.mockResolvedValue(user);

      await authService.forgotPassword(user.email);

      expect(cacheManager.set).toHaveBeenCalledWith(
        `password-reset-otp:${user.email}`,
        expect.any(String),
        300000,
      );
      expect(cacheManager.del).toHaveBeenCalledWith(
        `password-reset-otp-attempts:${user.email}`,
      );
      expect(emailService.sendOtpEmail).toHaveBeenCalled();
    });
  });

  describe('verifyResetOtp', () => {
    const email = 'john@example.com';

    it('verifies a correct OTP and clears counters', async () => {
      cacheManager.get.mockImplementation((key: string) => {
        if (key === `password-reset-otp:${email}`) return '123456';
        return null;
      });

      await authService.verifyResetOtp(email, '123456');

      expect(cacheManager.del).toHaveBeenCalledWith(
        `password-reset-otp:${email}`,
      );
      expect(cacheManager.del).toHaveBeenCalledWith(
        `password-reset-otp-attempts:${email}`,
      );
      expect(cacheManager.set).toHaveBeenCalledWith(
        `otp-verified-${email}`,
        true,
        10 * 60 * 1000,
      );
    });

    it('returns remaining attempts on first wrong OTP', async () => {
      cacheManager.get.mockImplementation((key: string) => {
        if (key === `password-reset-otp:${email}`) return '123456';
        return null;
      });

      await expect(
        authService.verifyResetOtp(email, '000000'),
      ).rejects.toThrow(BadRequestException);

      expect(cacheManager.set).toHaveBeenCalledWith(
        `password-reset-otp-attempts:${email}`,
        1,
        300000,
      );
    });

    it('invalidates OTP after 3 wrong attempts', async () => {
      cacheManager.get.mockImplementation((key: string) => {
        if (key === `password-reset-otp:${email}`) return '123456';
        if (key === `password-reset-otp-attempts:${email}`) return 2;
        return null;
      });

      await expect(
        authService.verifyResetOtp(email, '000000'),
      ).rejects.toThrow('OTP has been invalidated');

      expect(cacheManager.del).toHaveBeenCalledWith(
        `password-reset-otp:${email}`,
      );
      expect(cacheManager.del).toHaveBeenCalledWith(
        `password-reset-otp-attempts:${email}`,
      );
    });
  });
});
