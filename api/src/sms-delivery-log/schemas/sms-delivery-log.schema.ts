import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

export type SmsDeliveryLogDocument = SmsDeliveryLog & Document;

@Schema({ timestamps: true, versionKey: false, collection: 'sms_delivery_logs' })
export class SmsDeliveryLog {
    @Prop({ type: Types.ObjectId, ref: 'SmsMessage', required: true })
    smsMessage: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'MessageTrigger', index: true })
    trigger?: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Recipient', required: true })
    recipient: Types.ObjectId;

    @Prop()
    phoneNumber?: string;

    @Prop({ index: true })
    gatewayMessage?: string;

    @Prop({ index: true })
    gatewayMessageId?: string;

    @Prop({ index: true })
    refId?: string;

    @Prop({
        enum: ['pending', 'processing', 'sent', 'delivered', 'failed', 'skipped'],
        default: 'pending',
    })
    deliveryStatus: 'pending' | 'processing' | 'sent' | 'delivered' | 'failed' | 'skipped';

    @Prop({ type: Object })
    providerResponse?: Record<string, any>;

    @Prop()
    errorMessage?: string;

    @Prop()
    sentAt?: Date;

    @Prop()
    deliveredAt?: Date;

    @Prop()
    failureReason?: string;
}

export const SmsDeliveryLogSchema = SchemaFactory.createForClass(SmsDeliveryLog);
SmsDeliveryLogSchema.plugin(mongoosePaginate);
