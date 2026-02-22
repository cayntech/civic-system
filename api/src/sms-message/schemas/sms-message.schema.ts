import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

import { SmsMessageType } from '../enums/sms-message-type.enum';

export type SmsMessageDocument = SmsMessage & Document;

@Schema({ timestamps: true, versionKey: false, collection: 'sms_messages' })
export class SmsMessage {
    @Prop({ type: Types.ObjectId, ref: 'Campaign', required: true })
    campaign: Types.ObjectId;

    @Prop({ required: true, trim: true })
    content: string;

    @Prop({
        required: true,
        enum: SmsMessageType,
    })
    messageType: SmsMessageType;

    @Prop()
    scheduledAt?: Date;

    @Prop()
    sentAt?: Date;

    @Prop({
        enum: ['pending', 'processing', 'sent', 'failed'],
        default: 'pending',
    })
    status: 'pending' | 'processing' | 'sent' | 'failed';

    @Prop({ default: false })
    isProcessed: boolean;

    @Prop({ default: 0 })
    recipientCount: number;

    @Prop()
    failureReason?: string;

    @Prop({ default: true })
    isActive: boolean;
}

export const SmsMessageSchema = SchemaFactory.createForClass(SmsMessage);
SmsMessageSchema.plugin(mongoosePaginate);
