import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import { MailAction } from '../enums/mail-actions.enum';
import { User } from '../../user/schemas/user.schema';


export type MailConfigDocument = MailConfig & Document;

@Schema({ timestamps: true, versionKey: false, collection: 'mail_configs' })
export class MailConfig {
  @Prop({ required: true, unique: true })
  name: string;

  @Prop({ required: true })
  fromName: string;

  @Prop({ required: true })
  fromEmail: string;

  @Prop({ required: true })
  host: string;

  @Prop({ required: true })
  port: number;

  @Prop({ required: true })
  user: string;

  @Prop({ required: true })
  password: string;

  @Prop({ required: true, type: Boolean, default: false })
  secure: boolean;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({
    type: [String],
    validate: {
      validator: function (v: string[]) {
        return v.every((action) =>
          Object.values(MailAction).includes(action as MailAction),
        );
      },
      message: 'Invalid mail action value',
    },
    default: [],
  })
  allowedActions: MailAction[];

  @Prop({
    type: Types.ObjectId,
    ref: User.name,
    default: null,
  })
  createdBy: Types.ObjectId;
}

export const MailConfigSchema = SchemaFactory.createForClass(MailConfig);

// Add pagination plugin
MailConfigSchema.plugin(mongoosePaginate);
