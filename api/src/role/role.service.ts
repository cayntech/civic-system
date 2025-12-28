import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel } from 'mongoose';
import { BaseService } from '../common/services/base.service';
import { AVAILABLE_PERMISSIONS } from './constants/permissions.constant';
import { PermissionDto } from './dto/permission.dto';
import { Role } from './entities/role.entity';
import { RoleDocument } from './schemas/role.schema';

@Injectable()
export class RoleService extends BaseService<RoleDocument> {
  constructor(
    @InjectModel(Role.name)
    private roleModel: Model<RoleDocument> & PaginateModel<RoleDocument>,
  ) {
    super(roleModel, Role.name);
  }

  async create(createRoleDto: any, user: any) {
    try {
      return await super.create(createRoleDto, user);
    } catch (error) {
      console.error('RolesService create error:', error);
      throw error;
    }
  }

  remove(id: number) {
    return `This action removes a #${id} role`;
  }

  async getAvailablePermissions(): Promise<PermissionDto[]> {
    return AVAILABLE_PERMISSIONS;
  }

  async updateRolePermissions(
    roleId: string,
    ability: any[],
  ): Promise<RoleDocument> {
    try {
      console.log('=== SERVICE DEBUG ===');
      console.log('Incoming ability data:', JSON.stringify(ability, null, 2));

      // Ensure the ability data is properly structured
      const processedAbility = ability.map((rule, index) => {
        console.log(`Processing rule ${index}:`, JSON.stringify(rule, null, 2));

        const processedRule: any = {
          action: rule.action,
          subject: rule.subject,
        };

        // Add reason if present
        if (rule.reason !== undefined && rule.reason !== null) {
          processedRule.reason = rule.reason;
          console.log(`Added reason to rule ${index}:`, rule.reason);
        }

        // Add condition if present - this is crucial for read own permissions
        if (rule.condition !== undefined && rule.condition !== null) {
          processedRule.condition = rule.condition;
          console.log(
            `Added condition to rule ${index}:`,
            JSON.stringify(rule.condition, null, 2),
          );
        } else {
          console.log(`No condition for rule ${index}`);
        }

        console.log(
          `Final processed rule ${index}:`,
          JSON.stringify(processedRule, null, 2),
        );
        return processedRule;
      });

      console.log(
        'Final processed ability array:',
        JSON.stringify(processedAbility, null, 2),
      );

      const updatedRole = await this.roleModel.findByIdAndUpdate(
        roleId,
        { ability: processedAbility },
        { new: true, runValidators: true },
      );

      if (!updatedRole) {
        throw new Error('Role not found');
      }

      console.log(
        'Updated role from DB:',
        JSON.stringify(updatedRole.ability, null, 2),
      );
      console.log('=== END SERVICE DEBUG ===');

      return updatedRole;
    } catch (error) {
      console.error('RolesService updateRolePermissions error:', error);
      throw error;
    }
  }
}
