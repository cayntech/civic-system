/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable prettier/prettier */
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {
    const secret = configService.get<string>('jwtSecret');
    if (!secret) {
      throw new Error('JWT_SECRET must be defined in environment variables');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
      passReqToCallback: false, // Keep false for performance, Fastify handles this well
    });
  }

  async validate(payload: any) {
    const user = await this.authService.getUserByEmail(payload.email);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Validate sessionVersion to invalidate old tokens
    if (payload.sessionVersion !== undefined && user.sessionVersion !== undefined) {
      if (payload.sessionVersion !== user.sessionVersion) {
        throw new UnauthorizedException('Token has been invalidated. Please login again.');
      }
    }

    const { password, ...result } = user;
    // Ensure we always have the user ID available as both _id and id
    return {
      ...result,
      _id: result._id || payload.sub,
      id: result.id || payload.sub,
    };
  }
}
