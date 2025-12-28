import {
    IsString,
    IsEmail,
    IsEnum,
    IsOptional,
    IsMongoId,
    IsNotEmpty,
  } from 'class-validator';
  import { ApiProperty } from '@nestjs/swagger';
  import { Types } from 'mongoose';
  
  export class CreateUserDto {
    @ApiProperty({
      example: 'Mohamed',
      description: 'The first name of the user',
    })
    @IsNotEmpty()
    @IsString()
    firstName: string;
  
    @ApiProperty({
      example: 'Abdullahi',
      description: 'The last name of the user',
    })
    @IsNotEmpty()
    @IsString()
    lastName: string;
  
    @ApiProperty({
      example: 'abdullahi@gmail.com',
      description: 'The email address of the user',
    })
    @IsEmail()
    @IsNotEmpty()
    email: string;
  
    @ApiProperty({
      example: 'password123',
      description: 'The password for the user account',
    })
    @IsString()
    @IsNotEmpty()
    password: string;
  
    @ApiProperty({
      example: '252666666666',
      description: 'The phone number of the user',
    })
    @IsString()
    @IsOptional()
    phone: string;
  
    @ApiProperty({
      example: '507f1f77bcf86cd799439011',
      description: 'The role ID for the user',
    })
    @IsMongoId()
    @IsOptional()
    role: Types.ObjectId;
  
    @ApiProperty({
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
      description: 'The status of the user account',
    })
    @IsEnum(['active', 'inactive', 'suspended'])
    @IsOptional()
    status?: string;

    @ApiProperty({
      example: 'JD1234',
      description: 'The referral code for the user (for non-student users)',
    })
    @IsString()
    @IsOptional()
    referralCode?: string;
  }