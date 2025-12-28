/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import { RoleSeeder } from './role.seeder';
import { UserSeeder } from './user.seeder';
import { SmsProviderSeeder } from './sms-provider.seeder';

@Injectable()
export class SeederService {
  constructor(
    private readonly roleSeeder: RoleSeeder,
    private readonly userSeeder: UserSeeder,
    private readonly smsProviderSeeder: SmsProviderSeeder,
  ) { }

  async seed() {
    try {
      console.log('🌱 Starting database seeding...');

      // 1. Seed roles first (foundation)
      console.log('📋 Seeding roles...');
      await this.roleSeeder.seed();

      // 2. Seed users (depends on roles)
      console.log('👥 Seeding users...');
      await this.userSeeder.seed();

      // 3. Seed SMS providers
      console.log('📱 Seeding SMS providers...');
      await this.smsProviderSeeder.seed();

      console.log('✅ All seeds completed successfully!');
      console.log('🎉 Your platform is ready!');
    } catch (error) {
      console.error('❌ Seeding failed:', error);
      throw error;
    }
  }
}
