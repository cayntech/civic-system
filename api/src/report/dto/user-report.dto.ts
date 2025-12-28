import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsArray, IsString, IsDateString, IsInt, Min } from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class UserReportFilterDto {
  @ApiPropertyOptional({ type: [String], description: 'Filter by role IDs' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  role?: string[];

  @ApiPropertyOptional({ type: [String], description: 'Filter by status (active, inactive, suspended)' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  status?: string[];

  @ApiPropertyOptional({ type: [String], description: 'Filter by curriculum IDs' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  curriculum?: string[];

  @ApiPropertyOptional({ type: [String], description: 'Filter by level IDs' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  level?: string[];

  @ApiPropertyOptional({ description: 'Filter by verification status' })
  @IsOptional()
  @IsString()
  isVerified?: string;

  @ApiPropertyOptional({ description: 'Start date for filtering (ISO 8601)' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for filtering (ISO 8601)' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Page number', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}

export class UserReportItemDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty()
  email: string;

  @ApiPropertyOptional()
  phone?: string;

  @ApiPropertyOptional()
  role?: {
    _id: string;
    name: string;
  };

  @ApiProperty()
  status: string;

  @ApiProperty()
  isVerified: boolean;

  @ApiPropertyOptional()
  curriculum?: {
    _id: string;
    name: string;
    code: string;
  };

  @ApiPropertyOptional()
  level?: {
    _id: string;
    name: string;
  };

  @ApiPropertyOptional()
  class?: {
    _id: string;
    name: string;
  };

  @ApiProperty()
  createdAt: string;
}

export class UserSummaryDto {
  @ApiProperty()
  totalUsers: number;

  @ApiProperty()
  activeUsers: number;

  @ApiProperty()
  inactiveUsers: number;

  @ApiProperty()
  suspendedUsers: number;

  @ApiProperty()
  verifiedUsers: number;

  @ApiProperty()
  unverifiedUsers: number;

  @ApiProperty({ type: [Object] })
  byRole: Array<{ roleId: string; roleName: string; count: number }>;

  @ApiProperty({ type: [Object] })
  byStatus: Array<{ status: string; count: number; percentage: number }>;

  @ApiProperty({ type: [Object] })
  byCurriculum: Array<{ curriculumId: string; curriculumName: string; count: number }>;

  @ApiProperty({ type: [Object] })
  byLevel: Array<{ levelId: string; levelName: string; count: number }>;
}

export class UserReportResponseDto {
  @ApiProperty()
  totalCount: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;

  @ApiProperty({ type: [UserReportItemDto] })
  data: UserReportItemDto[];

  @ApiProperty({ type: UserSummaryDto })
  summary: UserSummaryDto;
}
