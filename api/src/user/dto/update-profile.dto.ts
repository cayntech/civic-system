import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsArray,
  IsBoolean,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SocialLinkDto {
  @ApiProperty({
    description: 'The social media platform',
    example: 'twitter',
  })
  @IsString()
  platform: string;

  @ApiProperty({
    description: 'The social media profile URL',
    example: 'https://twitter.com/johndoe',
  })
  @IsString()
  url: string;
}

export class UpdateProfileDto {
  @ApiProperty({
    description: 'The first name of the user',
    example: 'John',
  })
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiProperty({
    description: 'The last name of the user',
    example: 'Doe',
  })
  @IsString()
  @IsOptional()
  lastName?: string;

  @ApiProperty({
    description: 'The email of the user',
    example: 'miirshe@kaabeup.com',
  })
  @IsString()
  @IsOptional()
  email?: string;


  @ApiProperty({
    description: 'The phone number of the user',
    example: '+252618302314',
  })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({
    description: 'User biography',
    example: 'Full stack developer with 5 years of experience',
  })
  @IsString()
  @IsOptional()
  bio?: string;

  @ApiProperty({
    description: 'User skills',
    example: ['JavaScript', 'Node.js', 'React'],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  skills?: string[];

  @ApiProperty({
    description: 'User address',
    example: '123 Main St, City, Country',
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({
    description: 'User social media links',
    type: [SocialLinkDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SocialLinkDto)
  socialLinks?: SocialLinkDto[];

  @ApiProperty({
    description: 'Profile image URL',
    example: 'https://cdn.example.com/user/123/avatar.jpg',
    required: false,
  })
  @IsString()
  @IsOptional()
  profileImage?: string;

  @ApiProperty({
    description: 'User curriculum',
    example: '68a1ee16de7e7846d261f6ec',
    required: false,
  })
  @IsString()
  @IsOptional()
  curriculum?: string;

  @ApiProperty({
    description: 'User level',
    example: '68a1ee17de7e7846d261f6f5',
    required: false,
  })
  @IsString()
  @IsOptional()
  level?: string;

  @ApiProperty({
    description: 'User class',
    example: '68a1ee18de7e7846d261f700',
    required: false,
  })
  @IsString()
  @IsOptional()
  class?: string;
}
