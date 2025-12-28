/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { UpdateProfileDto } from 'src/user/dto/update-profile.dto';
import { Public } from '../constants/roles.enum';
import { AuthService } from './auth.service';
import {
  ChangePasswordDto,
  Disable2FADto,
  Enable2FADto,
  ForgotPasswordDto,
  LoginDto,
  ResendVerificationDto,
  ResetPasswordDto,
  UnlockSessionDto,
  Verify2FABackupCodeDto,
  Verify2FADto,
  VerifyEmailDto
} from './dto/auth.dto';

import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { getUserInfo } from './utils/user-info.util';
@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email and password' })
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Public()
  @Post('login/admin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with email and password' })
  async loginAdmin(@Body() loginDto: LoginDto) {
    loginDto.type = 'dashboard';
    return this.authService.login(loginDto);
  }

  @Post('refresh')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get new access token using refresh token' })
  async refresh(
    @Body('userId') userId: string,
    @Body('refreshToken') refreshToken: string,
  ) {
    console.log("refresh token", userId, refreshToken);
    console.log("refresh token", userId, refreshToken);
    return this.authService.refreshAccessToken(userId, refreshToken);
  }

  @Post('validate-token')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Validate access token without full authentication' })
  async validateToken(@Body('token') token: string) {
    console.log("validateToken", token);
    return this.authService.validateAccessToken(token);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout current user' })
  async logout(@Req() req: Request & { user: any }) {
    return this.authService.logout(req.user.sub);
  }

  @Public()
  @Post('verify-email')
  @ApiOperation({ summary: 'Verify email with token' })
  async verifyEmail(@Body() verifyEmailDto: VerifyEmailDto) {
    return this.authService.verifyEmail(verifyEmailDto.token);
  }

  @Public()
  @Post('resend-verification')
  @ApiOperation({ summary: 'Resend verification email' })
  async resendVerification(
    @Body() resendVerificationDto: ResendVerificationDto,
  ) {
    return this.authService.resendVerification(resendVerificationDto.email);
  }

  @Public()
  @Post('forgot-password')
  @ApiOperation({ summary: 'Request password reset' })
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto.email);
  }

  @Public()
  @Post('reset-password')
  @ApiOperation({ summary: 'Reset password with token' })
  async resetPassword(
    @Body() resetPasswordDto: ResetPasswordDto,
    @Req() req: Request,
  ) {
    const userInfo = getUserInfo(req);
    return this.authService.resetPassword(
      resetPasswordDto.token,
      resetPasswordDto.newPassword,
      userInfo,
    );
  }

  // get user info
  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get user info' })
  async getUserInfo(@Req() req: Request & { user: any }) {
    return this.authService.getUserInfo(req.user._id);
  }



  // Update user profile (curriculum, level, class)
  @Post('update-profile')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Update user profile with curriculum, level, and class',
  })
  async updateProfile(
    @Req() req: Request & { user: any },
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(req.user?._id, updateProfileDto);
  }


  // Change password
  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Change user password',
  })
  async changePassword(
    @Req() req: Request & { user: any },
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(req.user?._id, changePasswordDto);
  }

  // 2FA Endpoints

  @Post('2fa/setup')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Setup 2FA - Generate QR code and secret' })
  async setup2FA(@Req() req: Request & { user: any }) {
    return this.authService.setup2FA(req.user?._id);
  }

  @Post('2fa/enable')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Enable 2FA after verification' })
  async enable2FA(
    @Req() req: Request & { user: any },
    @Body() enable2FADto: Enable2FADto,
  ) {
    return this.authService.enable2FA(req.user?._id, enable2FADto);
  }

  @Public()
  @Post('2fa/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify 2FA code during login' })
  async verify2FA(@Body() verify2FADto: Verify2FADto) {
    return this.authService.verify2FA(verify2FADto);
  }

  @Public()
  @Post('2fa/verify-backup-code')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify 2FA backup code during login' })
  async verify2FABackupCode(
    @Body() verify2FABackupCodeDto: Verify2FABackupCodeDto,
  ) {
    return this.authService.verify2FABackupCode(verify2FABackupCodeDto);
  }

  @Post('2fa/disable')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Disable 2FA' })
  async disable2FA(
    @Req() req: Request & { user: any },
    @Body() disable2FADto: Disable2FADto,
  ) {
    return this.authService.disable2FA(req.user?._id, disable2FADto);
  }

  @Get('2fa/status')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get 2FA status' })
  async get2FAStatus(@Req() req: Request & { user: any }) {
    return this.authService.get2FAStatus(req.user?._id);
  }

  @Post('2fa/regenerate-backup-codes')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Regenerate backup codes' })
  async regenerateBackupCodes(
    @Req() req: Request & { user: any },
    @Body('password') password: string,
  ) {
    return this.authService.regenerateBackupCodes(req.user?._id, password);
  }

  // Session Lock
  @Post('session/lock')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Lock user session' })
  async lockSession(@Req() req: Request & { user: any }) {
    return this.authService.lockSession(req.user?._id);
  }

  @Post('session/unlock')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unlock user session with 2FA' })
  async unlockSession(
    @Req() req: Request & { user: any },
    @Body() unlockSessionDto: UnlockSessionDto,
  ) {
    return this.authService.unlockSession(
      req.user?._id,
      unlockSessionDto.token,
    );
  }


}
