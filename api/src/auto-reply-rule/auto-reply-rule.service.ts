import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel } from 'mongoose';
import { BaseService } from '../common/services/base.service';
import { AutoReplyRule, AutoReplyRuleDocument } from './schemas/auto-reply-rule.schema';

@Injectable()
export class AutoReplyRuleService extends BaseService<AutoReplyRuleDocument> {
    constructor(
        @InjectModel(AutoReplyRule.name)
        private autoReplyRuleModel: Model<AutoReplyRuleDocument> & PaginateModel<AutoReplyRuleDocument>,
    ) {
        super(autoReplyRuleModel, AutoReplyRule.name);
    }

    async toggleStatus(id: string): Promise<AutoReplyRuleDocument> {
        const rule = await this.findOne(id);
        if (!rule) {
            throw new NotFoundException(`AutoReplyRule with ID ${id} not found`);
        }
        return this.update(id, { isActive: !rule.isActive } as any);
    }

    async findReplyForMessage(smsMessageId: string, userFeedback: string): Promise<string | null> {
        const rules = await this.autoReplyRuleModel.find({
            smsMessage: smsMessageId,
            isActive: true,
        }).exec();

        if (!rules || rules.length === 0) return null;

        const normalizedFeedback = userFeedback.trim().toLowerCase();

        // 1. Try exact match (case-insensitive)
        const exactMatch = rules.find(r => r.userFeedback.trim().toLowerCase() === normalizedFeedback);
        if (exactMatch) return exactMatch.replyMessage;

        // 2. Try "any" match
        const anyMatch = rules.find(r => r.userFeedback.trim().toLowerCase() === 'any');
        if (anyMatch) return anyMatch.replyMessage;

        return null;
    }
}
