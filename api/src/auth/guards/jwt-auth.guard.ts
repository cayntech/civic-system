/* eslint-disable prettier/prettier */
import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../constants';
import { AuthenticatedRequest, PublicMetadata } from '../types/auth.types';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const publicMetadata = this.reflector.getAllAndOverride<PublicMetadata>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = request.headers['authorization'] as string | undefined;

    // If endpoint is public, try to authenticate if token exists, but don't require it
    if (publicMetadata?.isPublic) {
      if (token) {
        // Try to authenticate the user if token is provided
        return super.canActivate(context);
      }
      // No token provided, allow access without authentication
      return true;
    }

    // Non-public endpoint requires authentication
    if (!token) {
      throw new UnauthorizedException('No access token provided!');
    }

    return super.canActivate(context);
  }

  handleRequest(
    err: any,
    user: any,
    info: any,
    context: ExecutionContext,
  ): any {
    // For public endpoints, don't throw error if no user (allow unauthenticated access)
    const publicMetadata = this.reflector.getAllAndOverride<PublicMetadata>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (publicMetadata?.isPublic && (!user || err)) {
      // For public endpoints, return null user (will be handled by PoliciesGuard)
      return null;
    }

    // For non-public endpoints, require valid user
    if (err || !user) {
      throw err || new UnauthorizedException();
    }

    return user;
  }
}
