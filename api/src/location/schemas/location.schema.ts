import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

export type LocationDocument = Location & Document;

@Schema({ timestamps: true, versionKey: false })
export class Location {
    @Prop({ required: true, trim: true })
    country: string;

    @Prop({ required: true, trim: true })
    region: string;

    @Prop({ required: true, trim: true })
    district: string;
}

export const LocationSchema = SchemaFactory.createForClass(Location);
LocationSchema.plugin(mongoosePaginate);
