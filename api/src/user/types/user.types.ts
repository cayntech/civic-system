import { Document, Types } from 'mongoose';
import { User } from '../schemas/user.schema';
import { Role } from '../../role/schemas/role.schema';

export interface UserDocument extends User, Document {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export interface PopulatedUserDocument extends Omit<UserDocument, 'role'> {
  role: Role;
  _id: Types.ObjectId;
}

export interface PopulatedUser extends Omit<User, 'role'> {
  role: Role;
}
