import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

export type RecipientDocument = Recipient & Document;

@Schema({ timestamps: true, versionKey: false })
export class Recipient {
    @Prop({ trim: true })
    name?: string;

    @Prop({ required: true, unique: true, trim: true })
    phoneNumber: string;

    @Prop({ trim: true })
    location?: string;

    @Prop({ type: Number, min: 0, max: 120 })
    age?: number;

    @Prop({ trim: true })
    gender?: string;

    @Prop({ required: true, type: Boolean, default: true })
    optInStatus: boolean;

    @Prop({ required: true, type: Boolean, default: true })
    isActive: boolean;

    @Prop()
    registeredAt: Date;
}

export const RecipientSchema = SchemaFactory.createForClass(Recipient);
RecipientSchema.plugin(mongoosePaginate);
