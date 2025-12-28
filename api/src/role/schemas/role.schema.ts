import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import { Action } from '../../constants';

export type RoleDocument = Role & Document;

export class Ability {
  @Prop({ required: true, type: [String] })
  action: string | string[];

  @Prop({ required: true })
  subject: string;

  @Prop({ required: false })
  reason: string;

  @Prop({ required: false, type: Object })
  condition?: {
    own?: boolean;
    [key: string]: any;
  };
}

@Schema({
  timestamps: true,
  versionKey: false,
  toJSON: {
    virtuals: true,
  },
})
export class Role {
  @Prop({ required: true, unique: true, trim: true })
  name: string;

  @Prop({ type: [{ type: Object }], default: [] })
  ability: {
    action: Action | Action[];
    subject: string;
    reason?: string;
    condition?: {
      own?: boolean;
      [key: string]: any;
    };
  }[];

  @Prop({ default: 'active', enum: ['active', 'inactive'] })
  status: string;

  @Prop({ default: true })
  isDeletable: boolean;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    default: null,
  })
  createdBy: Types.ObjectId;
}

export const RoleSchema = SchemaFactory.createForClass(Role);
RoleSchema.plugin(mongoosePaginate);
