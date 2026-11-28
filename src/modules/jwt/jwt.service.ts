import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService as NestJwtService } from "@nestjs/jwt";
import { Response } from "express";
import { IUser } from '@/modules/user/interfaces/user.interface.js';
@Injectable()
export class JwtService {
  constructor(private readonly jwtService: NestJwtService) {}

  async generateAccessToken(info: IUser): Promise<any> {
    const id: string = info._id.toString();
    const payload: object = { sub: id, email: info.email, role: info.role };
    return this.jwtService.sign(payload, { expiresIn: "15m" });
  }

  async generateRefreshToken(info: IUser): Promise<any> {
    const payload: object = { sub: info._id, role: info.role };
    return this.jwtService.sign(payload, { expiresIn: "7d" });
  }

  async verifyToken(token: string): Promise<any> {
    try {
      return this.jwtService.verify(token);
    } catch {
      throw new UnauthorizedException({ message: "Invalid or expired token" });
    }
  }

  setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
  }

  clearAuthCookies(res: Response) {
    res.clearCookie('accessToken', {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    });

    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    });
  }
}