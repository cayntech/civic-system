/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Action } from '../../constants/roles.enum';
import { Role } from '../../role/schemas/role.schema';

@Injectable()
export class RoleSeeder {
  constructor(
    @InjectModel(Role.name) private readonly roleModel: Model<Role>,
  ) { }

  async seed() {
    const roles = [
      {
        name: 'Admin',
        ability: [
          {
            action: Action.Manage,
            subject: 'all',
            reason: 'Manage all users and content',
          },
        ],
        status: 'active',
        isDeletable: false,
      },
    ];

    try {
      // Clear existing roles
      await this.roleModel.deleteMany({});

      // Insert new roles
      await this.roleModel.insertMany(roles);
      console.log('✅ Roles seeded successfully');
    } catch (error) {
      console.error('❌ Error seeding roles:', error);
      throw error;
    }
  }
}
