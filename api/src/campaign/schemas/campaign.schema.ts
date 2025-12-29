import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

export type CampaignDocument = Campaign & Document;

@Schema({ timestamps: true, versionKey: false })
export class Campaign {
    @Prop({ required: true, trim: true })
    name: string;

    @Prop({ trim: true })
    description: string;

    @Prop({ required: true })
    startDate: Date;

    @Prop({ required: true })
    endDate: Date;

    @Prop({ required: true, type: Number })
    targetAudienceSize: number;

    @Prop({
        required: true,
        enum: ['active', 'inactive', 'paused', 'completed'],
        default: 'active',
    })
    status: 'active' | 'inactive' | 'paused' | 'completed';
}

export const CampaignSchema = SchemaFactory.createForClass(Campaign);
CampaignSchema.plugin(mongoosePaginate);
