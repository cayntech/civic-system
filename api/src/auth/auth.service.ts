/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable prettier/prettier */
import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../user/schemas/user.schema';
import { Role } from '../role/schemas/role.schema';
import { RegisterDto, LoginDto } from './dto/auth.dto';
import { ConfigService } from '@nestjs/config';
import { PopulatedUserDocument } from '../user/types/user.types';
import { MailService } from '../mail/mail.service';
import { randomBytes } from 'crypto';

import { UpdateProfileDto } from 'src/user/dto/update-profile.dto';
import { ChangePasswordDto } from './dto/auth.dto';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import {
  Enable2FADto,
  Verify2FADto,
  Disable2FADto,
  Verify2FABackupCodeDto,
} from './dto/auth.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly saltRounds: number;
  private readonly accessTokenExpiration: string;
  private readonly refreshTokenExpiration: string;
  private readonly jwtSecret: string;
  // Test login bypass configuration
  private readonly testPhoneNumber: string;
  private readonly testStaticOtp: string;
  private userRoleId: Types.ObjectId | null = null;
  private otpStorage: Map<
    string,
    { otp: string; expiresAt: Date; attempts: number }
  > = new Map();

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Role.name) private roleModel: Model<Role>,
    private jwtService: JwtService,
    private configService: ConfigService,
    private mailService: MailService,
  ) {
    this.saltRounds =
      this.configService.get<number>('BCRYPT_SALT_ROUNDS') || 10;
    this.accessTokenExpiration =
      this.configService.get<string>('JWT_ACCESS_EXPIRATION') || '15m';
    this.refreshTokenExpiration =
      this.configService.get<string>('JWT_REFRESH_EXPIRATION') || '7d';

    const jwtSecret = this.configService.get<string>('JWT_SECRET');
    if (!jwtSecret) {
      throw new Error('JWT_SECRET must be defined in environment variables');
    }
    this.jwtSecret = jwtSecret;

    // Initialize user role ID
    this.initializeUserRole();

    // Initialize test login bypass (can be overridden via env vars)
    this.testPhoneNumber = (
      this.configService.get<string>('TEST_PHONE_NUMBER') || '252618302314'
    ).replace(/\D/g, '');
    this.testStaticOtp =
      this.configService.get<string>('TEST_STATIC_OTP') || '123456';
  }

  private async initializeUserRole() {
    const userRole = await this.roleModel
      .findOne({ name: 'Student' })
      .select('_id');
    if (userRole) {
      this.userRoleId = userRole._id;
    }
  }

  private async generateTokens(userId: string, email: string) {
    // Increment sessionVersion to invalidate all existing tokens
    const user = (await this.userModel
      .findByIdAndUpdate(
        userId,
        { $inc: { sessionVersion: 1 } },
        { new: true }
      )
      .select('+sessionVersion')
      .populate({
        path: 'role',
        select: 'name ability',
      })
      .lean()) as unknown as PopulatedUserDocument & { sessionVersion: number };

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const payload = {
      sub: userId,
      email,
      role: user.role,
      ability: user.role?.ability || [],
      sessionVersion: user.sessionVersion || 0,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.sign(payload, {
        secret: this.jwtSecret,
        expiresIn: this.accessTokenExpiration,
      }),
      this.jwtService.sign(payload, {
        secret: this.jwtSecret,
        expiresIn: this.refreshTokenExpiration,
      }),
    ]);

    // Hash and store refresh token
    const refreshTokenHash = await bcrypt.hash(refreshToken, this.saltRounds);
    await this.userModel.findByIdAndUpdate(userId, {
      refreshToken: refreshTokenHash,
    });

    return { accessToken, refreshToken };
  }

  private generateVerificationToken(): string {
    return randomBytes(32).toString('hex');
  }

  private generateVerificationUrl(token: string): string {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');
    return `${frontendUrl}/auth/verify-email?token=${token}`;
  }

  private generateResetPasswordUrl(token: string): string {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');
    return `${frontendUrl}/auth/reset-password?token=${token}`;
  }



  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    // Find user with complete data and populate role
    const user = (await this.userModel
      .findOne({ email })
      .select('+password -refreshToken')
      .populate({
        path: 'role',
        select: 'name ability',
      })) as unknown as PopulatedUserDocument;

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    // Use the schema's comparePassword method
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status !== 'active') {
      throw new UnauthorizedException('Account is not active');
    }

    // If 2FA enabled, require second factor
    if ((user as any).twoFactorEnabled) {
      return {
        requires2FA: true,
        email: user.email,
        message: 'Please enter your 2FA code',
      } as any;
    }

    const tokens = await this.generateTokens(user._id.toString(), email);
    const userResponse = user.toObject();
    delete (userResponse as any).password;
    return { ...tokens, user: userResponse };
  }

  async logout(userId: string) {
    // Efficient update with lean query
    await this.userModel.findByIdAndUpdate(
      userId,
      { $unset: { refreshToken: 1, currentSessionToken: 1 } },
      { lean: true },
    );

    return {
      status: true,
      message: 'Logged out successfully',
    };
  }

  // ---------- 2FA ----------
  async setup2FA(userId: string): Promise<{
    success: boolean;
    secret?: string;
    qrCode?: string;
    backupCodes?: string[];
    message: string;
  }> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) throw new UnauthorizedException('User not found');
    if ((user as any).twoFactorEnabled) {
      throw new BadRequestException('2FA is already enabled for this account');
    }

    const secret = speakeasy.generateSecret({
      name: `SOM REVISION APP (${user.email})`,
      issuer: 'SOM REVISION APP',
    });

    if (!secret.otpauth_url)
      throw new BadRequestException('Failed to generate 2FA secret');
    const qrCode = await QRCode.toDataURL(secret.otpauth_url);

    const backupCodes = Array.from({ length: 10 }, () =>
      randomBytes(4).toString('hex').toUpperCase(),
    );
    await this.userModel.findByIdAndUpdate(userId, {
      twoFactorSecret: secret.base32,
    });
    return {
      success: true,
      secret: secret.base32,
      qrCode,
      backupCodes,
      message: '2FA setup initiated. Verify to enable.',
    };
  }

  async enable2FA(
    userId: string,
    dto: Enable2FADto,
  ): Promise<{ success: boolean; backupCodes: string[]; message: string }> {
    const user = await this.userModel
      .findById(userId)
      .select('+twoFactorSecret')
      .exec();
    if (!user) throw new UnauthorizedException('User not found');
    if ((user as any).twoFactorEnabled)
      throw new BadRequestException('2FA is already enabled');
    if (!(user as any).twoFactorSecret)
      throw new BadRequestException('Please setup 2FA first');

    const isValid = speakeasy.totp.verify({
      secret: (user as any).twoFactorSecret,
      encoding: 'base32',
      token: dto.token,
      step: 30,
      window: 0,
    });
    if (!isValid) throw new UnauthorizedException('Invalid 2FA code');

    const backupCodes = Array.from({ length: 10 }, () =>
      randomBytes(4).toString('hex').toUpperCase(),
    );
    const hashed = await Promise.all(
      backupCodes.map((c) => bcrypt.hash(c, this.saltRounds)),
    );
    await this.userModel.findByIdAndUpdate(userId, {
      twoFactorEnabled: true,
      backupCodes: hashed,
    });
    return { success: true, backupCodes, message: '2FA enabled successfully' };
  }

  async verify2FA(dto: Verify2FADto) {
    const user = await this.userModel
      .findOne({ email: dto.email })
      .select('+twoFactorSecret')
      .populate({ path: 'role', select: 'name ability' })
      .exec();
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (!(user as any).twoFactorEnabled || !(user as any).twoFactorSecret)
      throw new BadRequestException('2FA is not enabled for this account');
    const isValid = speakeasy.totp.verify({
      secret: (user as any).twoFactorSecret,
      encoding: 'base32',
      token: dto.token,
      step: 30,
      window: 0,
    });
    if (!isValid) throw new UnauthorizedException('Invalid 2FA code');
    const tokens = await this.generateTokens(
      (user._id as any).toString(),
      user.email,
    );
    const obj = user.toObject();
    delete (obj as any).password;
    delete (obj as any).twoFactorSecret;
    return { ...tokens, user: obj };
  }

  async verify2FABackupCode(dto: Verify2FABackupCodeDto) {
    const user = await this.userModel
      .findOne({ email: dto.email })
      .select('+backupCodes')
      .populate({ path: 'role', select: 'name ability' })
      .exec();
    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (!(user as any).twoFactorEnabled || !(user as any).backupCodes)
      throw new BadRequestException('2FA is not enabled for this account');
    let idx = -1;
    for (let i = 0; i < ((user as any).backupCodes as string[]).length; i++) {
      if (
        await bcrypt.compare(
          dto.backupCode.toUpperCase(),
          (user as any).backupCodes[i],
        )
      ) {
        idx = i;
        break;
      }
    }
    if (idx === -1) throw new UnauthorizedException('Invalid backup code');
    const updated = [...((user as any).backupCodes as string[])];
    updated.splice(idx, 1);
    await this.userModel.findByIdAndUpdate(user._id, { backupCodes: updated });
    const tokens = await this.generateTokens(
      (user._id as any).toString(),
      user.email,
    );
    const obj = user.toObject();
    delete (obj as any).password;
    delete (obj as any).backupCodes;
    return {
      ...tokens,
      user: obj,
      remainingBackupCodes: updated.length,
    } as any;
  }

  async disable2FA(userId: string, dto: Disable2FADto) {
    const user = await this.userModel
      .findById(userId)
      .select('+password +twoFactorSecret')
      .exec();
    if (!user) throw new UnauthorizedException('User not found');
    if (!(user as any).twoFactorEnabled)
      throw new BadRequestException('2FA is not enabled');
    const passOk = await (user as any).comparePassword(dto.password);
    if (!passOk) throw new UnauthorizedException('Invalid password');
    const isValid = speakeasy.totp.verify({
      secret: (user as any).twoFactorSecret,
      encoding: 'base32',
      token: dto.token,
      step: 30,
      window: 0,
    });
    if (!isValid) throw new UnauthorizedException('Invalid 2FA code');
    await this.userModel.findByIdAndUpdate(userId, {
      twoFactorEnabled: false,
      $unset: { twoFactorSecret: 1, backupCodes: 1 },
    });
    return { success: true, message: '2FA disabled successfully' };
  }

  async get2FAStatus(userId: string) {
    const user = await this.userModel
      .findById(userId)
      .select('+backupCodes')
      .lean();
    if (!user) throw new UnauthorizedException('User not found');
    return {
      enabled: (user as any).twoFactorEnabled || false,
      backupCodesCount: (user as any).backupCodes?.length || 0,
    };
  }

  async regenerateBackupCodes(userId: string, password: string) {
    const user = await this.userModel
      .findById(userId)
      .select('+password')
      .exec();
    if (!user) throw new UnauthorizedException('User not found');
    if (!(user as any).twoFactorEnabled)
      throw new BadRequestException('2FA is not enabled');
    const passOk = await (user as any).comparePassword(password);
    if (!passOk) throw new UnauthorizedException('Invalid password');
    const codes = Array.from({ length: 10 }, () =>
      randomBytes(4).toString('hex').toUpperCase(),
    );
    const hashed = await Promise.all(
      codes.map((c) => bcrypt.hash(c, this.saltRounds)),
    );
    await this.userModel.findByIdAndUpdate(userId, { backupCodes: hashed });
    return {
      success: true,
      backupCodes: codes,
      message: 'Backup codes regenerated successfully',
    };
  }

  // ---------- Session Lock ----------
  async lockSession(userId: string) {
    const user = await this.userModel.findById(userId).lean();
    if (!user) throw new UnauthorizedException('User not found');
    return { success: true, message: 'Session locked successfully' };
  }

  async unlockSession(userId: string, token: string) {
    const user = await this.userModel
      .findById(userId)
      .select('+twoFactorSecret')
      .lean();
    if (!user) throw new UnauthorizedException('User not found');
    if (!(user as any).twoFactorEnabled || !(user as any).twoFactorSecret) {
      throw new BadRequestException('2FA is not enabled for this account');
    }
    const isValid = speakeasy.totp.verify({
      secret: (user as any).twoFactorSecret,
      encoding: 'base32',
      token,
      step: 30,
      window: 1,
    });
    if (!isValid) throw new UnauthorizedException('Invalid 2FA code');
    return { success: true, message: 'Session unlocked successfully' };
  }

  async refreshAccessToken(userId: string, refreshToken: string) {
    try {
      const user = (await this.userModel
        .findById(userId)
        .select('+refreshToken +sessionVersion')
        .populate([
          {
            path: 'role',
            select: 'name ability',
          },
          {
            path: 'curriculum',
            select: 'name code',
          },
          {
            path: 'level',
            select: 'name type',
          },
          {
            path: 'class',
            select: 'name grade',
          },
        ])) as unknown as PopulatedUserDocument & { sessionVersion: number };

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      if (!user.refreshToken) {
        throw new UnauthorizedException('No refresh token found for user');
      }

      // Check if user account is active
      if (user.status !== 'active') {
        throw new UnauthorizedException(
          `Account is ${user.status}. Please contact support.`,
        );
      }

      const isRefreshTokenValid = await bcrypt.compare(
        refreshToken,
        user.refreshToken,
      );

      if (!isRefreshTokenValid) {
        // Invalid refresh token - force logout
        await this.userModel.findByIdAndUpdate(userId, {
          $unset: { refreshToken: 1 },
          $inc: { sessionVersion: 1 },
        });
        throw new UnauthorizedException(
          'Invalid refresh token. Please login again.',
        );
      }

      const payload = {
        sub: userId,
        email: user.email,
        role: user.role,
        ability: user.role?.ability || [],
        sessionVersion: user.sessionVersion || 0,
      };

      const accessToken = this.jwtService.sign(payload, {
        secret: this.jwtSecret,
        expiresIn: this.accessTokenExpiration,
      });

      // Return comprehensive response
      return {
        success: true,
        accessToken,
        user: {
          _id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          status: user.status,
          isVerified: user.isVerified,
          image: user.image,
          curriculum: user.curriculum,
          level: user.level,
          class: user.class,
        },
        expiresIn: this.accessTokenExpiration,
      };
    } catch (error) {
      this.logger.error(`Token refresh failed for user ${userId}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Validate if access token is still valid
   * Used for checking token expiry without making unnecessary API calls
   */
  async validateAccessToken(token: string): Promise<{
    valid: boolean;
    expired?: boolean;
    reason?: string;
  }> {
    try {
      const decoded = this.jwtService.verify(token, {
        secret: this.jwtSecret,
      });

      // Check if user still exists and is active
      const user = await this.userModel
        .findById(decoded.sub)
        .select('status sessionVersion')
        .lean();

      if (!user) {
        return { valid: false, reason: 'User not found' };
      }

      if (user.status !== 'active') {
        return { valid: false, reason: `Account is ${user.status}` };
      }

      // Check session version
      if (decoded.sessionVersion !== undefined && user.sessionVersion !== undefined) {
        if (decoded.sessionVersion !== user.sessionVersion) {
          return { valid: false, reason: 'Session invalidated' };
        }
      }

      return { valid: true };
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return { valid: false, expired: true, reason: 'Token expired' };
      }
      return { valid: false, reason: error.message };
    }
  }

  async verifyEmail(token: string) {
    try {
      // Find user with the verification token
      const user = await this.userModel.findOne({
        verificationToken: token,
        verificationTokenExpires: { $gt: new Date() },
        isVerified: false,
      });

      if (!user) {
        throw new UnauthorizedException(
          'Invalid or expired verification token',
        );
      }

      // Update user to verified and clear verification token
      await this.userModel.findByIdAndUpdate(user._id, {
        isVerified: true,
        $unset: { verificationToken: 1, verificationTokenExpires: 1 },
      });

      // Get updated user data without sensitive fields
      const updatedUser = await this.userModel
        .findById(user._id)
        .select(
          '-password -verificationToken -verificationTokenExpires -refreshToken -resetPasswordToken -resetTokenExpires -currentSessionToken',
        );

      return {
        success: true,
        message: 'Email verified successfully',
        user: updatedUser,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Email verification failed');
    }
  }

  async resendVerification(email: string) {
    try {
      // Find user by email
      const user = await this.userModel.findOne({
        email,
        isVerified: false,
      });

      if (!user) {
        throw new UnauthorizedException('User not found or already verified');
      }

      // Generate new verification token
      const verificationToken = this.generateVerificationToken();
      const verificationUrl = this.generateVerificationUrl(verificationToken);

      // Update user with new verification token
      await this.userModel.findByIdAndUpdate(user._id, {
        verificationToken,
        verificationTokenExpires: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
      });

      // Send new verification email
      const emailResult = await this.mailService.sendAccountVerificationEmail(
        user,
        verificationUrl,
        (user as any).createdAt,
      );

      if (!emailResult.success) {
        throw new Error('Failed to send verification email');
      }

      return {
        success: true,
        message: 'Verification email sent successfully',
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Failed to resend verification email');
    }
  }

  async forgotPassword(email: string) {
    try {
      // Find user by email
      const user = await this.userModel.findOne({ email }).lean();

      if (!user) {
        // For security reasons, don't reveal if email exists or not
        return {
          success: true,
          message:
            'If an account with that email exists, a password reset link has been sent.',
        };
      }

      // Generate reset token
      const resetToken = this.generateVerificationToken();
      const resetUrl = this.generateResetPasswordUrl(resetToken);

      // Update user with reset token (1 hour expiration)
      await this.userModel.findByIdAndUpdate(user._id, {
        resetPasswordToken: resetToken,
        resetTokenExpires: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
      });

      // Send reset password email
      const emailResult = await this.mailService.sendResetPasswordEmail(
        user,
        resetUrl,
      );

      if (!emailResult.success) {
        console.warn(
          'Failed to send reset password email:',
          emailResult.message,
        );
        return {
          success: true,
          message:
            "We've sent instructions to reset your password, please check your email.",
        };
      }

      return {
        success: true,
        message:
          "We've sent instructions to reset your password, please check your email.",
      };
    } catch (error) {
      return {
        success: true,
        message:
          "We've sent instructions to reset your password, please check your email.",
      };
    }
  }

  async resetPassword(token: string, newPassword: string, userInfo?: any) {
    try {
      // Find user with valid reset token
      const user = await this.userModel.findOne({
        resetPasswordToken: token,
        resetTokenExpires: { $gt: new Date() },
      });

      if (!user) {
        throw new UnauthorizedException('Invalid or expired reset token');
      }

      // Update password and clear reset token using save() to trigger pre-save middleware
      user.password = newPassword;
      user.resetPasswordToken = undefined;
      user.resetTokenExpires = undefined;
      await user.save();

      // Send password change success email with user info
      const emailResult =
        await this.mailService.sendPasswordChangedSuccessEmail(
          user,
          new Date(),
          userInfo,
        );

      if (!emailResult.success) {
        console.warn(
          'Failed to send password change success email:',
          emailResult.message,
        );
      }

      return {
        success: true,
        message: 'Password reset successfully',
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Password reset failed');
    }
  }



  async validateUser(email: string, password: string): Promise<any> {
    const user = (await this.userModel
      .findOne({ email })
      .select('+password')
      .populate('role')
      .lean()) as unknown as PopulatedUserDocument;

    if (!user) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    const { password: _, ...result } = user;
    return result;
  }

  async getUserByEmail(email: string): Promise<PopulatedUserDocument | null> {
    console.log('🔍 AuthService - Getting user by email:', email);

    try {
      const user = (await this.userModel
        .findOne({ email })
        .select('+sessionVersion')
        .populate('role')
        .lean()) as PopulatedUserDocument | null;

      if (user) {
        console.log('✅ AuthService - User found:', {
          id: user._id,
          email: user.email,
          status: user.status,
          role: user.role?.name,
        });
      } else {
        console.log('❌ AuthService - No user found for email:', email);
      }

      return user;
    } catch (error) {
      console.error(
        '❌ AuthService - Error getting user by email:',
        error.message,
      );
      throw error;
    }
  }

  async getUserInfo(userId: string) {
    const user = await this.userModel
      .findById(new Types.ObjectId(userId))
      .populate({
        path: 'role',
        select: 'name ability',
      })
      .populate('curriculum')
      .populate('level')
      .populate('class')
      .select(
        '-password -refreshToken -verificationToken -verificationTokenExpires -resetPasswordToken -resetTokenExpires -currentSessionToken',
      )
      .lean();

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }


  /**
   * Update user profile with curriculum, level, and class
   */
  async updateProfile(userId: string, updateData: UpdateProfileDto) {
    const updateFields: any = {};

    if (updateData.curriculum) {
      updateFields.curriculum = new Types.ObjectId(updateData.curriculum);
    }
    if (updateData.level) {
      updateFields.level = new Types.ObjectId(updateData.level);
    }
    if (updateData.class) {
      updateFields.class = new Types.ObjectId(updateData.class);
    }

    if (updateData.profileImage) {
      updateFields.profileImage = updateData.profileImage;
    }

    if (updateData.socialLinks) {
      updateFields.socialLinks = updateData.socialLinks;
    }

    if (updateData.skills) {
      updateFields.skills = updateData.skills;
    }

    if (updateData.bio) {
      updateFields.bio = updateData.bio;
    }

    if (updateData.phone) {
      updateFields.phone = updateData.phone;
    }

    if (updateData.firstName) {
      updateFields.firstName = updateData.firstName;
    }

    if (updateData.lastName) {
      updateFields.lastName = updateData.lastName;
    }

    if (updateData.email) {
      updateFields.email = updateData.email;
    }

    if (updateData.phone) {
      updateFields.phone = updateData.phone;
    }

    const updatedUser = await this.userModel
      .findByIdAndUpdate(userId, updateFields, {
        new: true,
        runValidators: true,
      })
      .populate('curriculum')
      .populate('level')
      .populate('class')
      .select(
        '-password -refreshToken -verificationToken -verificationTokenExpires -resetPasswordToken -resetTokenExpires -currentSessionToken',
      )
      .lean();

    if (!updatedUser) {
      throw new UnauthorizedException('User not found');
    }


    return {
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser,
    };
  }

  /**
   * Change user password
   */
  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
  ): Promise<{ success: boolean; message: string }> {
    const { currentPassword, newPassword, confirmPassword } = changePasswordDto;

    // Validate password confirmation
    if (newPassword !== confirmPassword) {
      throw new BadRequestException(
        'New password and confirmation do not match',
      );
    }

    // Find user with password
    const user = await this.userModel
      .findById(userId)
      .select('+password')
      .exec();

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await (user as any).comparePassword(
      currentPassword,
    );
    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // Update password (schema middleware will hash it)
    user.password = newPassword;
    await user.save();

    return {
      success: true,
      message: 'Password changed successfully',
    };
  }

}
