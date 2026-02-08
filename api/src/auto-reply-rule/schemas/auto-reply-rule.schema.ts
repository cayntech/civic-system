import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

export type AutoReplyRuleDocument = AutoReplyRule & Document;

@Schema({ timestamps: true, versionKey: false, collection: 'auto_reply_rules' })
export class AutoReplyRule {
    @Prop({ type: Types.ObjectId, ref: 'SmsMessage', required: true })
    smsMessage: Types.ObjectId;

    @Prop({ required: true, trim: true })
    userFeedback: string; // e.g. "1", "YES", "HELP"

    @Prop({ required: true, trim: true })
    replyMessage: string; // Auto reply SMS content

    @Prop({ default: true, type: Boolean })
    isActive: boolean;
}

export const AutoReplyRuleSchema = SchemaFactory.createForClass(AutoReplyRule);
AutoReplyRuleSchema.plugin(mongoosePaginate);
