import { Controller, Get, HttpStatus, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CheckPolicies,
  PoliciesGuard,
} from '../common/casl/guards/policy.guard';
import {
  UserReportFilterDto,
  UserReportResponseDto
} from './dto';
import { ReadReportPolicy } from './policies/report.policy';
import { ReportService } from './report.service';

@ApiTags('Reports')
@Controller('reports')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class ReportController {
  constructor(private readonly reportService: ReportService) { }



  @Get('users')
  @CheckPolicies(ReadReportPolicy)
  @ApiOperation({ summary: 'Get user report with filtering options' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User report retrieved successfully',
    type: UserReportResponseDto,
  })
  @ApiQuery({
    name: 'role',
    required: false,
    description: 'Filter by role IDs (comma-separated)',
    type: [String],
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by user status',
    enum: ['active', 'inactive', 'suspended'],
  })
  @ApiQuery({
    name: 'curriculum',
    required: false,
    description: 'Filter by curriculum IDs (comma-separated)',
    type: [String],
  })
  @ApiQuery({
    name: 'level',
    required: false,
    description: 'Filter by level IDs (comma-separated)',
    type: [String],
  })
  @ApiQuery({
    name: 'isVerified',
    required: false,
    description: 'Filter by verification status',
    type: String,
    enum: ['true', 'false'],
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Start date for user creation date range (ISO string)',
    type: String,
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'End date for user creation date range (ISO string)',
    type: String,
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number for pagination',
    type: Number,
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of items per page',
    type: Number,
    example: 10,
  })
  async getUserReport(
    @Query() filterDto: UserReportFilterDto,
  ): Promise<UserReportResponseDto> {
    const result = await this.reportService.getUserReport(filterDto);
    // Add DataTable-compatible shape while keeping existing fields for backward compatibility
    return {
      ...result,
      docs: result.data,
      totalDocs: result.totalCount,
    } as any;
  }

}
