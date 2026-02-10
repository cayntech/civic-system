import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel } from 'mongoose';
import { BaseService } from '../common/services/base.service';
import { Recipient, RecipientDocument } from './schemas/recipient.schema';
import { normalizePhoneNumber } from '../sms/utils/phone-number.util';
import { PhoneFormat } from '../sms/enums';

@Injectable()
export class RecipientService extends BaseService<RecipientDocument> {
    constructor(
        @InjectModel(Recipient.name)
        private recipientModel: Model<RecipientDocument> & PaginateModel<RecipientDocument>,
    ) {
        super(recipientModel, Recipient.name);
    }

    override async create(createDto: any, user: any): Promise<RecipientDocument> {
        const normalizedPhone = normalizePhoneNumber(createDto.phoneNumber, PhoneFormat.E164);

        if (!normalizedPhone) {
            throw new BadRequestException('Invalid Somali phone number format. Please provide a valid number.');
        }

        createDto.phoneNumber = normalizedPhone;
        return super.create(createDto, user);
    }

    override async update(id: string, updateDto: any): Promise<RecipientDocument> {
        if (updateDto.phoneNumber) {
            const normalizedPhone = normalizePhoneNumber(updateDto.phoneNumber, PhoneFormat.E164);

            if (!normalizedPhone) {
                throw new BadRequestException('Invalid Somali phone number format. Please provide a valid number.');
            }

            updateDto.phoneNumber = normalizedPhone;
        }
        return super.update(id, updateDto);
    }

    async toggleOptInStatus(id: string): Promise<RecipientDocument> {
        const recipient = await this.findOne(id);
        return this.update(id, { optInStatus: !recipient.optInStatus } as any);
    }

    async toggleIsActive(id: string): Promise<RecipientDocument> {
        const recipient = await this.findOne(id);
        return this.update(id, { isActive: !recipient.isActive } as any);
    }

    async findByPhoneNumber(phoneNumber: string): Promise<RecipientDocument | null> {
        const normalizedPhone = normalizePhoneNumber(phoneNumber, PhoneFormat.E164);
        return this.recipientModel.findOne({ phoneNumber: normalizedPhone || phoneNumber }).exec();
    }
}
