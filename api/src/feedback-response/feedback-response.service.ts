import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel } from 'mongoose';
import { BaseService } from '../common/services/base.service';
import { FeedbackResponse, FeedbackResponseDocument } from './schemas/feedback-response.schema';

@Injectable()
export class FeedbackResponseService extends BaseService<FeedbackResponseDocument> {
    constructor(
        @InjectModel(FeedbackResponse.name)
        private feedbackResponseModel: Model<FeedbackResponseDocument> & PaginateModel<FeedbackResponseDocument>,
    ) {
        super(feedbackResponseModel, FeedbackResponse.name);
    }

    async logResponse(data: Partial<FeedbackResponse>): Promise<FeedbackResponseDocument> {
        return this.feedbackResponseModel.create(data);
    }
}
