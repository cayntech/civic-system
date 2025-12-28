import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../user/schemas/user.schema';
import { Role } from '../role/schemas/role.schema';
import { SeederService } from './seeders/seeder.service';

@Injectable()
export class AutoSeedService implements OnModuleInit {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Role.name) private readonly roleModel: Model<Role>,
    private readonly seederService: SeederService,
  ) { }

  async onModuleInit(): Promise<void> {
    try {
      console.log('🔍 Checking if database needs seeding...');

      // Check if roles exist
      const roleCount = await this.roleModel.countDocuments();
      console.log(`📊 Found ${roleCount} roles in database`);

      // Check if users exist
      const userCount = await this.userModel.countDocuments();
      console.log(`👥 Found ${userCount} users in database`);

      // If any of the essential data is missing, run seeding
      if (roleCount === 0 || userCount === 0) {
        console.log('🌱 Essential data missing, starting auto-seeding...');
        await this.seederService.seed();
        console.log('✅ Auto-seeding completed successfully!');
      } else {
        console.log(
          '✅ Database already has all essential data, skipping seeding',
        );
      }
    } catch (error) {
      console.error('❌ Auto-seeding failed:', error);
      // Don't throw error to prevent app startup failure
      console.log(
        '⚠️  App will continue without seeding. You can run manual seeding later.',
      );
    }
  }
}
