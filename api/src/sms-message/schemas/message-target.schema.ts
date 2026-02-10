import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

export type MessageTargetDocument = MessageTarget & Document;

@Schema({ timestamps: true, versionKey: false, collection: 'message_targets' })
export class MessageTarget {
    @Prop({ type: Types.ObjectId, ref: 'SmsMessage', required: true })
    smsMessage: Types.ObjectId;

    @Prop({ type: [{ type: Types.ObjectId, ref: 'Location' }], default: [] })
    locations: Types.ObjectId[];

    @Prop({ type: [{ type: Types.ObjectId, ref: 'RecipientGroup' }], default: [] })
    groups: Types.ObjectId[];

    @Prop({ type: [{ type: Types.ObjectId, ref: 'Recipient' }], default: [] })
    recipients: Types.ObjectId[];

    @Prop({ default: true })
    onlyOptedIn: boolean;

    @Prop({ default: true })
    onlyActive: boolean;

    @Prop({ default: false })
    targetAll: boolean;
}

export const MessageTargetSchema = SchemaFactory.createForClass(MessageTarget);
MessageTargetSchema.plugin(mongoosePaginate);
