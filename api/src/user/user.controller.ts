import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  CheckPolicies,
  PoliciesGuard,
} from '../common/casl/guards/policy.guard';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import {
  PaginationQueryDto,
  PopulateDto,
} from '../common/dto/pagination-query.dto';
import { BaseController } from '../common/controllers/base.controller';
import { User } from '../common/decorators/user.decorator';
// import { BunnyStorageService } from '../utils/bunny/services/bunny-storage.service';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RoleService } from '../role/role.service';
import { BulkDeleteUserDto } from './dto/bulk-delete-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ChangeRoleDto } from './dto/change-role.dto';
import { UserChangeStatusDto } from './dto/change-status.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import {
  CreateUserPolicy,
  DeleteUserPolicy,
  ReadUserPolicy,
  UpdateUserPolicy,
} from './policies/user.policy';
import { UserDocument } from './schemas/user.schema';

import { Types } from 'mongoose';
import { UserService } from './user.service';

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class UserController extends BaseController<UserDocument> {
  constructor(
    private readonly userService: UserService,
    // private readonly bunnyStorageService: BunnyStorageService,
    private readonly roleService: RoleService,
  ) {
    super(userService, 'User');
  }

  @Get()
  @CheckPolicies(ReadUserPolicy)
  async findAll(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
    if (query.query && query.query.role) {
      const roleName = query.query.role;
      const role = await this.roleService.findOneBy({
        name: { $regex: `^${roleName}$`, $options: 'i' },
      });
      if (!role) {
        throw new BadRequestException(`Role with name '${roleName}' not found`);
      }
      console.log(role);
      query.query.role = role._id;
    }

    return super.findAll(query, user);
  }

  @Get(':id')
  @CheckPolicies(ReadUserPolicy)
  async findOne(
    @Param('id') id: string,
    @ParseQuery() query: { populate?: PopulateDto[] },
  ) {
    return this.userService.findOne(id, query?.populate);
  }

  @Post()
  @CheckPolicies(CreateUserPolicy)
  async create(@Body() createUserDto: CreateUserDto, @User() user: any) {
    // For general user creation, role must be explicitly provided
    // For role-specific creation, use /users/student or /users/instructor
    if (createUserDto.role) {
      createUserDto.role = new Types.ObjectId(createUserDto.role);
    }
    return super.create(createUserDto, user);
  }

  @Patch(':id')
  @CheckPolicies(UpdateUserPolicy)
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    if (updateUserDto.role) {
      updateUserDto.role = new Types.ObjectId(updateUserDto.role);
    }
    return this.userService.update(id, updateUserDto);
  }

  @ApiOperation({ summary: 'Mark user as verified' })
  @Patch(':id/verify')
  @CheckPolicies(UpdateUserPolicy)
  async verifyUser(@Param('id') id: string) {
    return this.userService.verifyUser(id, true);
  }

  @ApiOperation({ summary: 'Change user status' })
  @Patch(':id/status')
  @CheckPolicies(UpdateUserPolicy)
  async changeStatus(
    @Param('id') id: string,
    @Body() changeStatusDto: UserChangeStatusDto,
    @User() user: any,
  ) {
    return this.userService.changeStatus(id, changeStatusDto.status);
  }

  @ApiOperation({ summary: 'Change user role' })
  @Patch(':id/role')
  @CheckPolicies(UpdateUserPolicy)
  async changeRole(
    @Param('id') id: string,
    @Body() changeRoleDto: ChangeRoleDto,
    @User() user: any,
  ) {
    return this.userService.changeRole(id, changeRoleDto.roleId.toString());
  }

  @ApiOperation({ summary: 'Get user profile' })
  @Get('profile')
  async getProfile(@User() user: any) {
    return this.userService.getProfile(user._id);
  }

  @ApiOperation({ summary: 'Update user profile' })
  @Post('profile')
  async updateProfile(
    @User() user: any,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.userService.updateProfile(user._id, updateProfileDto);
  }

  @ApiOperation({ summary: 'Change user password' })
  @Put('profile/password')
  async changePassword(
    @User() user: any,
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.userService.changePassword(user._id, changePasswordDto);
  }



  @Delete('bulk/delete')
  @CheckPolicies(DeleteUserPolicy)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete multiple users (DELETE method)' })
  async bulkDelete(@Body() bulkDeleteDto: BulkDeleteUserDto) {
    const { ids } = bulkDeleteDto;
    const deletedIds: string[] = [];
    const notFoundIds: string[] = [];

    for (const id of ids) {
      try {
        await this.userService.delete(id);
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
}
