import { PartialType, ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsOptional, IsString, ValidateNested } from 'class-validator';
import { CreateUserDto } from './create-user.dto';
import { SocialLinkDto } from './update-profile.dto';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @ApiProperty({
    description: 'User biography',
    example: 'Full stack developer with 5 years of experience',
    required: false,
  })
  @IsString()
  @IsOptional()
  bio?: string;

  @ApiProperty({
    description: 'User skills',
    example: ['JavaScript', 'Node.js', 'React'],
    required: false,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  skills?: string[];

  @ApiProperty({
    description: 'User address',
    example: '123 Main St, City, Country',
    required: false,
  })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({
    description: 'User social media links',
    type: [SocialLinkDto],
    required: false,
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SocialLinkDto)
  @IsOptional()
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
    description: 'The referral code for the user (for non-student users)',
    example: 'JD1234',
    required: false,
  })
  @IsString()
  @IsOptional()
  referralCode?: string;
}
