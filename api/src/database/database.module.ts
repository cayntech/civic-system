import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DatabaseConfigService } from '../config/database.config';
import { ConnectionManagerService } from './connection-manager.service';
import { SeederModule } from './seeders/seeder.module';
import { AutoSeedService } from './auto-seed.service';

// Schemas

import { Role, RoleSchema } from '../role/schemas/role.schema';
import {
  SmsProvider,
  SmsProviderSchema,
} from '../sms/schemas/sms-provider.schema';
import { User, UserSchema } from '../user/schemas/user.schema';

@Global()
@Module({
  imports: [
    MongooseModule.forRootAsync({
      useClass: DatabaseConfigService,
    }),
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Role.name, schema: RoleSchema },
      { name: SmsProvider.name, schema: SmsProviderSchema },
    ]),
    SeederModule,
  ],
  providers: [DatabaseConfigService, ConnectionManagerService, AutoSeedService],
  exports: [DatabaseConfigService, ConnectionManagerService],
})
export class DatabaseModule { }
