import { Controller, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PoliciesGuard } from '../common/casl/guards/policy.guard';
import { BaseController } from '../common/controllers/base.controller';
import { CampaignService } from './campaign.service';
import { CampaignDocument } from './schemas/campaign.schema';

@ApiTags('Campaigns')
@Controller('campaigns')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class CampaignController extends BaseController<CampaignDocument> {
    constructor(private readonly campaignService: CampaignService) {
        super(campaignService, 'Campaign');
    }
}
