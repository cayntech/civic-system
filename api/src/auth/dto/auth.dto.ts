import {
  IsEmail,
  IsString,
  MinLength,
  IsOptional,
  IsBoolean,
  Equals,
  IsNotEmpty,
  Matches,
  IsMongoId,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({
    description: 'Must be true to register',
    default: true,
    required: true,
  })
  @IsBoolean()
  @IsNotEmpty()
  @Equals(true, { message: 'Terms must be accepted to register' })
  acceptedTerms: boolean;
}

export class LoginDto {
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  password: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  type?: string;
}

export class VerifyEmailDto {
  @ApiProperty({ description: 'Verification token received via email' })
  @IsString()
  @IsNotEmpty()
  token: string;
}

export class ResendVerificationDto {
  @ApiProperty({ description: 'Email address to resend verification to' })
  @IsEmail()
  email: string;
}

export class AuthResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  refreshToken: string;

  @ApiProperty()
  user: any;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}

export class TokensResponseDto {
  @ApiProperty()
  accessToken: string;

  @ApiProperty()
  refreshToken: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ description: 'Email address to send reset instructions to' })
  @IsEmail()
  @IsNotEmpty()
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({
    description: 'Reset token from email',
    example: 'abc123def456...',
  })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({
    description: 'New password',
    example: 'newPassword123!',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message:
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
  })
  newPassword: string;
}

export class UpdateProfileDto {
  @ApiProperty({
    description: 'Curriculum ID',
    example: '507f1f77bcf86cd799439011',
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsMongoId()
  curriculum?: string;

  @ApiProperty({
    description: 'Level ID',
    example: '507f1f77bcf86cd799439012',
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsMongoId()
  level?: string;

  @ApiProperty({
    description: 'Class ID',
    example: '507f1f77bcf86cd799439013',
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsMongoId()
  class?: string;
}

export class ChangePasswordDto {
  @ApiProperty({
    description: 'Current password',
    example: 'currentPassword123!',
  })
  @IsString()
  @IsNotEmpty()
  currentPassword: string;

  @ApiProperty({
    description: 'New password',
    example: 'newPassword123!',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message:
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
  })
  newPassword: string;

  @ApiProperty({
    description: 'Confirm new password',
    example: 'newPassword123!',
  })
  @IsString()
  @IsNotEmpty()
  confirmPassword: string;
}

export class Verify2FADto {
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty({ description: '6-digit TOTP code' })
  @IsString()
  @MinLength(6)
  token: string;
}

export class Enable2FADto {
  @ApiProperty({ description: '6-digit TOTP code to confirm enabling' })
  @IsString()
  @MinLength(6)
  token: string;
}

export class Verify2FABackupCodeDto {
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'One-time backup code' })
  @IsString()
  @MinLength(6)
  backupCode: string;
}

export class Disable2FADto {
  @ApiProperty({ description: 'Account password for confirmation' })
  @IsString()
  password: string;

  @ApiProperty({ description: '6-digit TOTP code' })
  @IsString()
  @MinLength(6)
  token: string;
}

export class UnlockSessionDto {
  @ApiProperty({ description: '6-digit TOTP code to unlock' })
  @IsString()
  @MinLength(6)
  token: string;
}
