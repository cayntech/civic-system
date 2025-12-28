/* eslint-disable @typescript-eslint/require-await */
/* eslint-disable prettier/prettier */
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { RoleSeeder } from './role.seeder';
import { UserSeeder } from './user.seeder';
import { SmsProviderSeeder } from './sms-provider.seeder';
import { SeederService } from './seeder.service';

// Schemas
import { Role, RoleSchema } from '../../role/schemas/role.schema';
import { User, UserSchema } from '../../user/schemas/user.schema';
import {
  SmsProvider,
  SmsProviderSchema,
} from '../../sms/schemas/sms-provider.schema';

@Module({
  imports: [
    ConfigModule.forRoot(),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
      }),
      inject: [ConfigService],
    }),
    MongooseModule.forFeature([
      { name: Role.name, schema: RoleSchema },
      { name: User.name, schema: UserSchema },
      { name: SmsProvider.name, schema: SmsProviderSchema },
    ]),
  ],
  providers: [
    RoleSeeder,
    UserSeeder,
    SmsProviderSeeder,
    SeederService,
  ],
  exports: [SeederService],
})
export class SeederModule { }
