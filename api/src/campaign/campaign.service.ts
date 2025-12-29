import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel } from 'mongoose';
import { BaseService } from '../common/services/base.service';
import { Campaign, CampaignDocument } from './schemas/campaign.schema';

@Injectable()
export class CampaignService extends BaseService<CampaignDocument> {
    constructor(
        @InjectModel(Campaign.name)
        private campaignModel: Model<CampaignDocument> & PaginateModel<CampaignDocument>,
    ) {
        super(campaignModel, Campaign.name);
    }
}
