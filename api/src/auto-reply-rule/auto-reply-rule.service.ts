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
}
