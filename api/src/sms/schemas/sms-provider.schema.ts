import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Model, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';

import { User } from '../../user/schemas/user.schema';

enum SMS_PROVIDER_STATUS {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

export type SmsProviderDocument = SmsProvider & Document;

@Schema({
  timestamps: true,
  versionKey: false,
  toJSON: {
    virtuals: true,
  },
  collection: 'sms_providers',
})
export class SmsProvider {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  slug: string;

  @Prop({
    default: SMS_PROVIDER_STATUS.ACTIVE,
    enum: Object.values(SMS_PROVIDER_STATUS),
  })
  status: string;

  @Prop({ type: Object, default: {} })
  parameters: Record<string, any>;

  @Prop({
    type: Types.ObjectId,
    ref: User.name,
    default: null,
  })
  createdBy: Types.ObjectId;
}

const SmsProviderSchema = SchemaFactory.createForClass(SmsProvider);

// Add mongoose-paginate-v2 plugin
SmsProviderSchema.plugin(mongoosePaginate);

SmsProviderSchema.index({ slug: 1, status: 1 });

export { SmsProviderSchema };
