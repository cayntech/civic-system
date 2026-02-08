import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

export type RecipientDocument = Recipient & Document;

@Schema({ timestamps: true, versionKey: false })
export class Recipient {
    @Prop({ required: true, unique: true, trim: true })
    phoneNumber: string;

    @Prop({ type: Types.ObjectId, ref: 'Location' })
    location: Types.ObjectId;

    @Prop({ type: [{ type: Types.ObjectId, ref: 'RecipientGroup' }], default: [] })
    groupIds: Types.ObjectId[];

    @Prop({ required: true, default: 'so', trim: true })
    languageCode: string;

    @Prop({ required: true, type: Boolean, default: true })
    optInStatus: boolean;

    @Prop({ required: true, type: Boolean, default: true })
    isActive: boolean;

    @Prop()
    registeredAt: Date;
}

export const RecipientSchema = SchemaFactory.createForClass(Recipient);
RecipientSchema.plugin(mongoosePaginate);
