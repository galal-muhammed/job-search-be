import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '../user/schema/user.schema.js';
import { Model } from 'mongoose';
import { SignUpDto } from './dto/signUp.dto.js';
import { checkEmail } from '@/common/utils/email.util.js';
import { checkPhone } from '@/common/utils/phone.util.js';
import { comparePass, hashPass } from '@/common/utils/bycrpt.util.js';
import { SignInDto } from './dto/signIn.dto.js';
import { JwtService } from '@/modules/jwt/jwt.service.js';
import { IUser } from '@/modules/user/interfaces/user.interface.js';
import { UpdatePasswordDto } from './dto/updatePassword.dto.js';
import { generateOtp } from '../../common/utils/geterateOtp.util.js';
import { EmailService } from '../../shared/services/email.service.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { ResetPassDto } from './dto/resetPassword.dto.js';
import {
  RefreshToken,
  RefreshTokenDocument,
} from './schema/refresh-token.schema.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
    @InjectModel(RefreshToken.name)
    private refreshTokenModel: Model<RefreshTokenDocument>,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  async signUp(userData: SignUpDto) {
    const emailExists = await checkEmail(userData.email, this.userModel);
    const phoneNumberExists = await checkPhone(
      userData.mobileNumber,
      this.userModel,
    );
    if (emailExists) {
      throw new ConflictException('Email already exists');
    }
    if (phoneNumberExists) {
      throw new ConflictException('mobil number already exists');
    }
    const hashedPassword = await hashPass(userData.password);
    const user = await this.userModel.create({
      ...userData,
      password: hashedPassword,
    });
    const { password: _password, ...userWithoutPassword } = user.toObject();
    return userWithoutPassword;
  }

  async signIn(userData: SignInDto) {
    const { identifier, password } = userData;
    const user = await this.userModel
      .findOne({
        $or: [
          { email: identifier },
          { recoveryEmail: identifier },
          { mobileNumber: identifier },
        ],
      })
      .select('+password');
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const isMatch = await comparePass(password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const accessToken = this.jwtService.generateAccessToken(user);
    const { token: refreshToken, jti } =
      this.jwtService.generateRefreshToken(user);

    await this.storeRefreshToken(user._id.toString(), jti);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
      },
    };
  }

  async refreshTokens(refreshToken: string) {
    const decodedToken = this.jwtService.verifyRefreshToken(refreshToken);
    const userId = decodedToken.sub;
    const jti = decodedToken.jti;

    // Atomic rotation: find and delete the refresh token in one operation.
    // If null is returned, the token was already used (potential reuse/theft).
    const storedToken = await this.refreshTokenModel.findOneAndDelete({ jti });

    if (!storedToken) {
      await this.revokeAllUserRefreshTokens(userId);
      throw new UnauthorizedException(
        'Refresh token has been revoked. Please sign in again.',
      );
    }

    const data: IUser | null = await this.userModel.findById(userId);
    if (!data) throw new UnauthorizedException('User not found');

    const newAccessToken = this.jwtService.generateAccessToken(data);
    const { token: newRefreshToken, jti: newJti } =
      this.jwtService.generateRefreshToken(data);

    await this.storeRefreshToken(userId, newJti);

    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
  }

  async logout(refreshToken: string) {
    try {
      const decodedToken = this.jwtService.verifyRefreshToken(refreshToken);
      await this.refreshTokenModel.deleteOne({ jti: decodedToken.jti });
    } catch {
      // Ignore invalid/expired refresh tokens; still clear cookies on client.
    }
  }

  async updatePassword(userId: string, dto: UpdatePasswordDto) {
    const user = await this.userModel.findById(userId).select('+password');
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const isMatch = await comparePass(dto.oldPassword, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Old password is incorrect');
    }
    user.password = await hashPass(dto.newPassword);
    await user.save();

    // Revoke all refresh tokens after password change
    await this.revokeAllUserRefreshTokens(userId);
  }

  async forgotPassword(email: string) {
    const user = await this.userModel.findOne({ email });
    if (user) {
      const otp = generateOtp();
      await this.cacheManager.set(`password-reset-otp:${email}`, otp, 300000);
      await this.cacheManager.del(`password-reset-otp-attempts:${email}`);
      await this.emailService.sendOtpEmail(email, otp);
    }
  }

  async verifyResetOtp(email: string, otp: string) {
    const storedOtp = await this.cacheManager.get(
      `password-reset-otp:${email}`,
    );
    if (!storedOtp) {
      throw new BadRequestException('OTP expired or not found');
    }
    if (storedOtp !== otp) {
      const attemptsKey = `password-reset-otp-attempts:${email}`;
      const currentAttempts = Number(
        (await this.cacheManager.get<number>(attemptsKey)) ?? 0,
      );
      const newAttempts = currentAttempts + 1;
      const maxAttempts = 3;

      if (newAttempts >= maxAttempts) {
        await this.cacheManager.del(`password-reset-otp:${email}`);
        await this.cacheManager.del(attemptsKey);
        throw new BadRequestException(
          'OTP has been invalidated after 3 failed attempts. Please request a new OTP.',
        );
      }

      await this.cacheManager.set(attemptsKey, newAttempts, 300000);
      const remaining = maxAttempts - newAttempts;
      throw new BadRequestException(
        `Invalid OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      );
    }
    await this.cacheManager.del(`password-reset-otp:${email}`);
    await this.cacheManager.del(`password-reset-otp-attempts:${email}`);
    await this.cacheManager.set(`otp-verified-${email}`, true, 10 * 60 * 1000);
  }

  async isOtpVerified(email: string): Promise<void> {
    const isVerified = await this.cacheManager.get(`otp-verified-${email}`);
    if (!isVerified) {
      throw new BadRequestException({
        message:
          'OTP has not been verified. You cannot reset the password without OTP verification.',
      });
    }
  }

  async resetPassword(resetPass: ResetPassDto): Promise<void> {
    const user = await this.userModel.findOne({ email: resetPass.email });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    user.password = await hashPass(resetPass.password);
    await user.save();
    await this.cacheManager.del(`otp-verified-${resetPass.email}`);

    // Revoke all refresh tokens after password reset
    await this.revokeAllUserRefreshTokens(user._id.toString());
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  private async storeRefreshToken(userId: string, jti: string): Promise<void> {
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.refreshTokenModel.create({ userId, jti, expiresAt });
  }

  private async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    await this.refreshTokenModel.deleteMany({ userId });
  }
}
