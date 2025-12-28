import { NestFactory } from '@nestjs/core';
import { SeederModule } from './seeder.module';
import { SmsProviderSeeder } from './sms-provider.seeder';

async function bootstrap() {
  const app = await NestFactory.create(SeederModule);
  const smsSeeder = app.get(SmsProviderSeeder);

  try {
    await smsSeeder.seed();
    console.log('SMS providers seeding completed successfully');
  } catch (error) {
    console.error('SMS providers seeding failed:', error);
  } finally {
    await app.close();
  }
}

bootstrap();
