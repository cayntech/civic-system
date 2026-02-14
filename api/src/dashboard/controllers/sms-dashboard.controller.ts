/* eslint-disable prettier/prettier */
import { Controller, Get, UseGuards } from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBearerAuth,
} from '@nestjs/swagger';
import { SmsDashboardService } from '../services/sms-dashboard.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PoliciesGuard, CheckPolicies } from '../../common/casl/guards/policy.guard';
import { User } from '../../common/decorators/user.decorator';
import { ReadDashboardPolicy } from '../policies/dashboard.policy';

@ApiTags('Dashboard - SMS/Campaign')
@Controller('dashboard/sms')
@UseGuards(JwtAuthGuard, PoliciesGuard)
@ApiBearerAuth()
export class SmsDashboardController {
    constructor(
        private readonly smsDashboardService: SmsDashboardService,
    ) { }

    @Get('status')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get SMS/Campaign status overview',
        description: 'Returns key metrics for campaigns, messages, and delivery',
    })
    @ApiResponse({
        status: 200,
        description: 'SMS status summary',
    })
    async getSmsStatus(@User() user: any) {
        return this.smsDashboardService.getSmsStatus(user);
    }

    @Get('campaign-trends')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get campaign creation trends',
        description: 'Returns monthly campaign creation data for the last 12 months',
    })
    @ApiResponse({
        status: 200,
        description: 'Campaign trends data',
    })
    async getCampaignTrends(@User() user: any) {
        return this.smsDashboardService.getCampaignTrends(user);
    }

    @Get('message-trends')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get message trends',
        description: 'Returns monthly message volume data for the last 12 months',
    })
    @ApiResponse({
        status: 200,
        description: 'Message trends data',
    })
    async getMessageTrends(@User() user: any) {
        return this.smsDashboardService.getMessageTrends(user);
    }

    @Get('feedback-distribution')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get feedback distribution by type',
        description: 'Returns breakdown of feedback responses by type',
    })
    @ApiResponse({
        status: 200,
        description: 'Feedback distribution data',
    })
    async getFeedbackDistribution(@User() user: any) {
        return this.smsDashboardService.getFeedbackDistribution(user);
    }

    @Get('delivery-distribution')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get delivery status distribution',
        description: 'Returns breakdown of SMS delivery logs by status',
    })
    @ApiResponse({
        status: 200,
        description: 'Delivery distribution data',
    })
    async getDeliveryDistribution(@User() user: any) {
        return this.smsDashboardService.getDeliveryDistribution(user);
    }

    @Get('delivery-trends')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get delivery trends',
        description: 'Returns monthly delivered vs failed trends',
    })
    @ApiResponse({
        status: 200,
        description: 'Delivery trends data',
    })
    async getDeliveryTrends(@User() user: any) {
        return this.smsDashboardService.getDeliveryTrends(user);
    }

    @Get('recent-campaigns')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get recent campaigns',
        description: 'Returns the 5 most recently created campaigns',
    })
    @ApiResponse({
        status: 200,
        description: 'List of recent campaigns',
    })
    async getRecentCampaigns(@User() user: any) {
        return this.smsDashboardService.getRecentCampaigns(user);
    }

    @Get('recent-feedback')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get recent feedback responses',
        description: 'Returns the 10 most recently received feedback messages',
    })
    @ApiResponse({
        status: 200,
        description: 'List of recent feedback',
    })
    async getRecentFeedback(@User() user: any) {
        return this.smsDashboardService.getRecentFeedback(user);
    }

    @Get('feedback-trends')
    @CheckPolicies(ReadDashboardPolicy)
    @ApiOperation({
        summary: 'Get feedback trends',
        description: 'Returns monthly feedback volume data for the last 12 months',
    })
    @ApiResponse({
        status: 200,
        description: 'Feedback trends data',
    })
    async getFeedbackTrends(@User() user: any) {
        return this.smsDashboardService.getFeedbackTrends(user);
    }
}
