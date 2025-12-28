import { Module } from '@nestjs/common';
import { RoleService } from './role.service';
import { RoleController } from './role.controller';
import { PoliciesGuard } from '../common/casl/guards/policy.guard';
import { MongooseModule } from '@nestjs/mongoose';
import { Role, RoleSchema } from './schemas/role.schema';
import { CaslModule } from '../common/casl/casl.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Role.name, schema: RoleSchema
      }
    ]),
    CaslModule
  ],
  controllers: [RoleController],
  providers: [RoleService, PoliciesGuard],
  exports: [RoleService]
})
export class RoleModule { }
