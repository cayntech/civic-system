import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

import {
    RecipientSelectionType,
    TriggerStatus,
    TriggerType,
} from '../enums/message-trigger.enum';

export type MessageTriggerDocument = MessageTrigger & Document;

@Schema({ timestamps: true, versionKey: false, collection: 'message_triggers' })
export class MessageTrigger {
    @Prop({ type: Types.ObjectId, ref: 'SmsMessage', required: true, index: true })
    message: Types.ObjectId;

    @Prop({ enum: TriggerType, required: true })
    triggerType: TriggerType;

    @Prop({ enum: RecipientSelectionType, required: true })
    recipientType: RecipientSelectionType;

    @Prop({ index: true })
    scheduledAt?: Date;

    @Prop({
        enum: TriggerStatus,
        default: TriggerStatus.PENDING,
        index: true,
    })
    status: TriggerStatus;

    @Prop({ default: 0 })
    totalRecipients: number;

    @Prop({ default: 0 })
    sentCount: number;

    @Prop({ default: 0 })
    failedCount: number;

    @Prop({ default: 0 })
    skippedCount: number;

    // Target snapshot (captured at trigger time)
    @Prop({ type: [{ type: Types.ObjectId, ref: 'Recipient' }], default: [] })
    recipients: Types.ObjectId[];

    @Prop({ type: [{ type: Types.ObjectId, ref: 'RecipientGroup' }], default: [] })
    groups: Types.ObjectId[];

    @Prop({ type: [{ type: Types.ObjectId, ref: 'Location' }], default: [] })
    locations: Types.ObjectId[];

    @Prop({ default: false })
    targetAll: boolean;

    @Prop({ default: true })
    onlyOptedIn: boolean;

    @Prop({ default: true })
    onlyActive: boolean;

    @Prop({ type: Object, default: {} })
    filter: Record<string, any>;

    @Prop()
    failureReason?: string;

    @Prop()
    processedAt?: Date;

    @Prop({ type: Types.ObjectId, ref: 'User' })
    createdBy?: Types.ObjectId;
}

export const MessageTriggerSchema = SchemaFactory.createForClass(MessageTrigger);
MessageTriggerSchema.plugin(mongoosePaginate);
