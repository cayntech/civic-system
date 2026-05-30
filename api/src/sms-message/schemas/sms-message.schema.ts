import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

import { SmsMessageType } from '../enums/sms-message-type.enum';
import { SmsMessageStatus } from '../enums/sms-message-status.enum';

export type SmsMessageDocument = SmsMessage & Document;

@Schema({ timestamps: true, versionKey: false, collection: 'sms_messages' })
export class SmsMessage {
    @Prop({ type: Types.ObjectId, ref: 'Campaign', required: true })
    campaign: Types.ObjectId;

    @Prop({ required: true, trim: true })
    title: string;

    @Prop({ required: true, trim: true })
    content: string;

    @Prop({
        required: true,
        enum: SmsMessageType,
    })
    messageType: SmsMessageType;

    @Prop({ required: true, default: 'so', trim: true })
    languageCode: string;

    @Prop({
        enum: SmsMessageStatus,
        default: SmsMessageStatus.DRAFT,
    })
    status: SmsMessageStatus;

    @Prop({ type: Types.ObjectId, ref: 'User' })
    createdBy?: Types.ObjectId;

    @Prop({ default: true })
    isActive: boolean;
}

export const SmsMessageSchema = SchemaFactory.createForClass(SmsMessage);
SmsMessageSchema.plugin(mongoosePaginate);
