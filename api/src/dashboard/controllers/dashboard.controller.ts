/* eslint-disable prettier/prettier */
import { Controller, Get, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import {
    CheckPolicies,
    PoliciesGuard,
} from '../../common/casl/guards/policy.guard';
import { DashboardService } from '../services/dashboard.service';
import { ReadDashboardPolicy } from '../policies/dashboard.policy';

@ApiTags('Dashboard')
@Controller('dashboard')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class DashboardController {
    constructor(private readonly dashboardService: DashboardService) { }

    @Get('stats')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({ summary: 'Get dashboard statistics' })
    @ApiResponse({
        status: HttpStatus.OK,
        description: 'Dashboard statistics retrieved successfully',
    })
    async getDashboardStats() {
        return this.dashboardService.getDashboardStats();
    }
}
