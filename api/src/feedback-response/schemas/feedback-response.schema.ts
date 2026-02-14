import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

export type FeedbackResponseDocument = FeedbackResponse & Document;

@Schema({ timestamps: true, versionKey: false, collection: 'feedback_responses' })
export class FeedbackResponse {
    @Prop({ type: Types.ObjectId, ref: 'Recipient' })
    recipient?: Types.ObjectId;

    @Prop({ required: true, trim: true })
    phoneNumber: string;

    @Prop({ type: Types.ObjectId, ref: 'Campaign', required: true })
    campaign: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'SmsMessage' })
    smsMessage?: Types.ObjectId;

    @Prop({ required: true, trim: true })
    responseText: string;

    @Prop({
        enum: ['numeric', 'yes_no', 'keyword', 'text'],
        required: true,
    })
    responseType: 'numeric' | 'yes_no' | 'keyword' | 'text';

    @Prop({
        enum: ['normal', 'flagged', 'high'],
        default: 'normal',
    })
    riskLevel: 'normal' | 'flagged' | 'high';

    @Prop({ required: true })
    receivedAt: Date;
}

export const FeedbackResponseSchema = SchemaFactory.createForClass(FeedbackResponse);
FeedbackResponseSchema.plugin(mongoosePaginate);
