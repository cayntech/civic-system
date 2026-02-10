import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

export type SmsDeliveryLogDocument = SmsDeliveryLog & Document;

@Schema({ timestamps: true, versionKey: false, collection: 'sms_delivery_logs' })
export class SmsDeliveryLog {
    @Prop({ type: Types.ObjectId, ref: 'SmsMessage', required: true })
    smsMessage: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Recipient', required: true })
    recipient: Types.ObjectId;

    @Prop({ required: true, index: true })
    gatewayMessage: string;

    @Prop({
        enum: ['pending', 'sent', 'delivered', 'failed'],
        default: 'pending',
    })
    deliveryStatus: 'pending' | 'sent' | 'delivered' | 'failed';

    @Prop()
    deliveredAt?: Date;

    @Prop()
    failureReason?: string;
}

export const SmsDeliveryLogSchema = SchemaFactory.createForClass(SmsDeliveryLog);
SmsDeliveryLogSchema.plugin(mongoosePaginate);
