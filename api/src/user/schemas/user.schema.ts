import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import mongoosePaginate from 'mongoose-paginate-v2';
import { randomUUID } from 'crypto';

export type UserDocument = User & Document;

@Schema({
  timestamps: true,
  versionKey: false,
  toJSON: {
    virtuals: true,
    transform: (_doc, ret: any) => {
      delete ret.password;
      delete ret.refreshToken;
      delete ret.resetPasswordToken;
      delete ret.resetTokenExpires;
      delete ret.sessionId;
      delete ret.sessionVersion;
      return ret;
    },
  },
})
export class User {
  // identity
  @Prop({ required: true, trim: true })
  firstName: string;

  @Prop({ required: true, trim: true })
  lastName: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ unique: true, sparse: true, trim: true, type: String })
  phone?: string;

  // auth secrets
  @Prop({ required: true, select: false })
  password: string;

  // store hashed refresh token if you keep it (recommended: hash!)
  @Prop({ select: false })
  refreshToken?: string;

  // role & status
  @Prop({ type: Types.ObjectId, ref: 'Role', required: true })
  role: Types.ObjectId;

  @Prop({
    default: 'active',
    enum: ['active', 'inactive', 'suspended'],
    type: String,
  })
  status: 'active' | 'inactive' | 'suspended';

  // verification & profile
  @Prop({ default: false })
  isVerified: boolean;

  @Prop({ type: String })
  image?: string;

  @Prop({ type: String })
  profileImage?: string;

  @Prop({ type: String })
  bio?: string;

  @Prop({ type: String })
  address?: string;

  @Prop({ type: [String] })
  skills?: string[];

  @Prop({
    type: [
      {
        platform: { type: String },
        url: { type: String },
      },
    ],
  })
  socialLinks?: Array<{ platform: string; url: string }>;

  // recovery & verification tokens
  @Prop({ select: false, type: String })
  resetPasswordToken?: string;

  @Prop({ select: false, type: Date })
  resetTokenExpires?: Date;

  @Prop({ select: false, type: String })
  currentSessionToken?: string; // optional legacy; not used in the new model

  @Prop({ select: false, type: String })
  verificationToken?: string;

  // 2FA
  @Prop({ default: false, type: Boolean })
  twoFactorEnabled?: boolean;

  @Prop({ select: false, type: String })
  twoFactorSecret?: string;

  @Prop({ type: [String], default: [], select: false })
  backupCodes?: string[];

  // ---- SINGLE-SESSION CONTROL ----
  // short opaque ID we embed in JWTs; if it changes, old tokens die
  @Prop({ select: false, default: null, type: String })
  sessionId?: string | null;

  // bump on every forced re-login; old tokens with older version are invalid
  @Prop({ select: false, default: 0 })
  sessionVersion: number;

  @Prop({ type: Types.ObjectId, ref: 'Class' })
  class?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Level' })
  level?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Curriculum' })
  curriculum?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  createdBy: Types.ObjectId | null;

  // referral code for non-student users (marketing purposes)
  @Prop({ unique: true, sparse: true, trim: true, type: String })
  referralCode?: string;

  // helpers
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.virtual('fullName').get(function (this: UserDocument) {
  return `${this.firstName} ${this.lastName}`;
});

UserSchema.plugin(mongoosePaginate);

// add indexes
UserSchema.index({ referralCode: 1 }, { sparse: true });

// hash password
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (e) {
    next(e as any);
  }
});

// compare password
UserSchema.methods.comparePassword = async function (candidate: string) {
  return bcrypt.compare(candidate, this.password);
};

// set default role if none
UserSchema.pre('save', async function (next) {
  if (!this.role) {
    try {
      const Role = this.model('Role');
      const student = await Role.findOne({ name: 'Student' }).lean();
      if (student?._id) this.role = student._id as Types.ObjectId;
    } catch (_) {}
  }
  next();
});


/** Start a new session
 *  - if strictSingleSession is true and sessionId exists, throw
 *  - if force is true, rotate session (invalidate old tokens)
 */
UserSchema.methods.startSession = async function (
  this: UserDocument,
  {
    strictSingleSession = true,
    force = false,
  }: { strictSingleSession?: boolean; force?: boolean } = {},
) {
  if (this.sessionId && strictSingleSession && !force) {
    const err: any = new Error('User already has an active session');
    err.code = 'ALREADY_LOGGED_IN';
    throw err;
  }
  if (force) {
    this.sessionVersion = (this.sessionVersion || 0) + 1;
  }
  this.sessionId = randomUUID();
  await this.save();
  return { sessionId: this.sessionId, sessionVersion: this.sessionVersion };
};
