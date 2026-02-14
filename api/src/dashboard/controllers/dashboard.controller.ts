/* eslint-disable prettier/prettier */
import { Controller, Get, UseGuards } from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBearerAuth,
} from '@nestjs/swagger';
import { SystemDashboardService } from '../services/dashboard.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '../../common/casl/guards/policy.guard';
import { User } from '../../common/decorators/user.decorator';
import { ReadDashboardPolicy } from '../policies/dashboard.policy';

@ApiTags('Dashboard - System')
@Controller('dashboard/system')
@UseGuards(JwtAuthGuard, PoliciesGuard)
@ApiBearerAuth()
export class SystemDashboardController {
    constructor(
        private readonly systemDashboardService: SystemDashboardService,
    ) { }

    @Get('status')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get system status overview',
        description: 'Returns key system metrics including user counts',
    })
    @ApiResponse({
        status: 200,
        description: 'System status summary',
    })
    async getSystemStatus(@User() user: any) {
        return this.systemDashboardService.getSystemStatus(user);
    }

    @Get('growth')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get user growth metrics',
        description: 'Returns month-over-month user growth data',
    })
    @ApiResponse({
        status: 200,
        description: 'User growth data',
    })
    async getUserGrowth(@User() user: any) {
        return this.systemDashboardService.getUserGrowth(user);
    }

    @Get('distribution')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get user distribution by status',
        description: 'Returns breakdown of users by status',
    })
    @ApiResponse({
        status: 200,
        description: 'User distribution data',
    })
    async getUserDistribution(@User() user: any) {
        return this.systemDashboardService.getUserDistribution(user);
    }

    @Get('recent-users')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get recent users',
        description: 'Returns the 10 most recently registered users',
    })
    @ApiResponse({
        status: 200,
        description: 'List of recent users',
    })
    async getRecentUsers(@User() user: any) {
        return this.systemDashboardService.getRecentUsers(user);
    }
}
