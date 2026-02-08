import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

export type RecipientGroupDocument = RecipientGroup & Document;

@Schema({ timestamps: true, versionKey: false, collection: 'recipient_groups' })
export class RecipientGroup {
    @Prop({ required: true, trim: true })
    name: string;

    @Prop({ trim: true })
    description?: string;

    @Prop({ type: [Types.ObjectId], ref: 'Recipient', default: [] })
    recipients: Types.ObjectId[];

    @Prop({ required: true, type: Boolean, default: true })
    isActive: boolean;
}

export const RecipientGroupSchema = SchemaFactory.createForClass(RecipientGroup);
RecipientGroupSchema.plugin(mongoosePaginate);
