import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel } from 'mongoose';
import { BaseService } from '../common/services/base.service';
import { RecipientGroup, RecipientGroupDocument } from './schemas/recipient-group.schema';
import { RecipientService } from '../recipient/recipient.service';

@Injectable()
export class RecipientGroupService extends BaseService<RecipientGroupDocument> {
    constructor(
        @InjectModel(RecipientGroup.name)
        private recipientGroupModel: Model<RecipientGroupDocument> & PaginateModel<RecipientGroupDocument>,
        private readonly recipientService: RecipientService,
    ) {
        super(recipientGroupModel, RecipientGroup.name);
    }

    async addRecipients(groupId: string, recipients: string[]): Promise<RecipientGroupDocument> {
        // Validate all recipients exist
        for (const recipientId of recipients) {
            const exists = await this.recipientService.exists({ _id: recipientId });
            if (!exists) {
                throw new BadRequestException(`Recipient with ID ${recipientId} does not exist`);
            }
        }

        const result = await this.recipientGroupModel.findByIdAndUpdate(
            groupId,
            { $addToSet: { recipients: { $each: recipients } } },
            { new: true },
        ).exec();

        if (!result) {
            throw new NotFoundException(`Recipient group with ID ${groupId} not found`);
        }
        return result;
    }

    async removeRecipients(groupId: string, recipients: string[]): Promise<RecipientGroupDocument> {
        const result = await this.recipientGroupModel.findByIdAndUpdate(
            groupId,
            { $pull: { recipients: { $in: recipients } } },
            { new: true },
        ).exec();

        if (!result) {
            throw new NotFoundException(`Recipient group with ID ${groupId} not found`);
        }
        return result;
    }
    async getRecipientIdsForGroups(groupIds: string[]): Promise<string[]> {
        const groups = await this.recipientGroupModel.find({ _id: { $in: groupIds } }).select('recipients').exec();
        const recipientIds = groups.flatMap((g) => g.recipients.map((r) => r.toString()));
        return [...new Set(recipientIds)]; // Return unique IDs
    }
}
