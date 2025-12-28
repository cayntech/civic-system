/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User } from '../../user/schemas/user.schema';
import { Role } from '../../role/schemas/role.schema';

@Injectable()
export class UserSeeder {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Role.name) private readonly roleModel: Model<Role>,
  ) { }

  private async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  }

  async seed() {
    try {
      // Find admin role
      const adminRole = await this.roleModel.findOne({ name: 'Admin' });

      if (!adminRole) {
        throw new Error('Admin role not found. Please run role seeder first.');
      }

      const users = [
        {
          firstName: 'Admin',
          lastName: 'User',
          email: 'admin@example.com',
          password: await this.hashPassword('Admin@123'),
          role: adminRole._id,
          status: 'active',
          isVerified: true,
          phone: '+252610000000',
        },
      ];

      // Clear existing users
      await this.userModel.deleteMany({});

      // Create users
      await this.userModel.insertMany(users);
      console.log('✅ Users seeded successfully');
    } catch (error) {
      console.error('❌ Error seeding users:', error);
      throw error;
    }
  }
}
