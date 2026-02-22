import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CheckPolicies,
  PoliciesGuard,
} from '../common/casl/guards/policy.guard';
import { BaseController } from '../common/controllers/base.controller';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import { User } from '../common/decorators/user.decorator';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { BulkDeleteDto } from '../common/dto/bulk-delete.dto';
import { CreateRoleDto } from './dto/create-role.dto';
import { PermissionDto } from './dto/permission.dto';
import { UpdateRolePermissionsDto } from './dto/update-role-permissions.dto';
import {
  CreateRolePolicy,
  DeleteRolePolicy,
  ReadRolePolicy,
  UpdateRolePolicy,
} from './policies/role.policy';
import { RoleService } from './role.service';
import { RoleDocument } from './schemas/role.schema';

@ApiTags('Roles')
@Controller('roles')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class RoleController extends BaseController<RoleDocument> {
  constructor(private readonly roleService: RoleService) {
    super(roleService, 'Role');
  }

  @Post()
  @CheckPolicies(CreateRolePolicy)
  async create(@Body() createRoleDto: CreateRoleDto, @User() user: any) {
    return super.create(createRoleDto, user);
  }

  @Get()
  @CheckPolicies(ReadRolePolicy)
  async findAll(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
    return super.findAll(query, user);
  }

  @Get('search')
  @CheckPolicies(ReadRolePolicy)
  async search(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
    return super.search(query, user);
  }

  @Patch(':id')
  @CheckPolicies(UpdateRolePolicy)
  async update(
    @Param('id') id: string,
    @Body() updateRoleDto: Partial<CreateRoleDto>,
  ) {
    return super.update(id, updateRoleDto);
  }

  @Delete(':id')
  @CheckPolicies(DeleteRolePolicy)
  async delete(@Param('id') id: string) {
    return super.delete(id);
  }

  @Delete()
  @CheckPolicies(DeleteRolePolicy)
  async deleteMany(@Body('filter') filter: Record<string, any>) {
    return super.deleteMany(filter);
  }

  @Delete('bulk/delete')
  @CheckPolicies(DeleteRolePolicy)
  @ApiOperation({ summary: 'Delete multiple roles' })
  async bulkDelete(@Body() bulkDeleteDto: BulkDeleteDto) {
    const { ids } = bulkDeleteDto;
    const deletedIds: string[] = [];
    const notFoundIds: string[] = [];

    for (const id of ids) {
      try {
        await this.roleService.delete(id);
        deletedIds.push(id);
      } catch (error) {
        if (error.message?.includes('not found')) {
          notFoundIds.push(id);
        } else {
          throw error;
        }
      }
    }

    return {
      deletedCount: deletedIds.length,
      deletedIds,
      notFoundIds,
    };
  }

  @Get('permissions')
  @CheckPolicies(ReadRolePolicy)
  @ApiOperation({
    summary: 'Get all available permissions for role assignment',
  })
  async getAvailablePermissions(): Promise<PermissionDto[]> {
    return this.roleService.getAvailablePermissions();
  }

  @Patch(':id/permissions')
  @CheckPolicies(UpdateRolePolicy)
  @ApiOperation({ summary: 'Update role permissions' })
  async updateRolePermissions(
    @Param('id') id: string,
    @Body() updateRolePermissionsDto: UpdateRolePermissionsDto,
  ): Promise<RoleDocument> {
    const result = await this.roleService.updateRolePermissions(
      id,
      updateRolePermissionsDto.ability,
    );

    console.log(
      'Updated role result:',
      JSON.stringify(result.ability, null, 2),
    );
    console.log('=== END DEBUG ===');

    return result;
  }
}
