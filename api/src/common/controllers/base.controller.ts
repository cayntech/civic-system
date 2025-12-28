import {
  BadRequestException,
  Body,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Document } from 'mongoose';

import { PoliciesGuard } from '../casl/guards/policy.guard';
import { ParseQuery } from '../decorators/parse-query.decorator';
import { User } from '../decorators/user.decorator';
import { PaginationQueryDto, PopulateDto } from '../dto/pagination-query.dto';
import { BaseService } from '../services/base.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

export interface SearchParams {
  keyword: string;
  fields: string[];
  limit?: number;
}

export abstract class BaseController<T extends Document> {
  constructor(
    protected readonly service: BaseService<T>,
    private readonly _modelName: string,
  ) {}

  protected get modelName(): string {
    return this._modelName;
  }

  protected transformCreateDto(dto: any): Partial<T> {
    return dto;
  }

  protected transformUpdateDto(dto: any): Partial<T> {
    return dto;
  }

  @Post()
  @UseGuards(JwtAuthGuard, PoliciesGuard)
  @ApiOperation({ summary: 'Create a new resource' })
  async create(@Body() createDto: any, @User() user: any): Promise<T> {
    try {
      const transformed = this.transformCreateDto(createDto);
      return this.service.create(transformed, user);
    } catch (error) {
      throw error;
    }
  }

  @Post('bulk')
  @UseGuards(JwtAuthGuard, PoliciesGuard)
  @ApiOperation({ summary: 'Create multiple resources' })
  async createMany(@Body() createDtos: any[], @User() user: any): Promise<T[]> {
    if (createDtos.length === 0) {
      throw new BadRequestException('No resources to create');
    }
    const transformed = createDtos.map((dto) => this.transformCreateDto(dto));
    return this.service.createMany(transformed, user._id);
  }

  @Get()
  @UseGuards(JwtAuthGuard, PoliciesGuard)
  @ApiOperation({ summary: 'Get all resources with pagination' })
  async findAll(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
    return this.service.findAll(query, user);
  }

  @Get('search')
  @UseGuards(JwtAuthGuard, PoliciesGuard)
  @ApiOperation({ summary: 'Search resources' })
  async search(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
    const searchParams: SearchParams = {
      keyword: query.search?.keyword || '',
      fields: query.search?.fields || [],
      limit: query.options?.limit,
    };
    return this.service.search(searchParams, user);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, PoliciesGuard)
  @ApiOperation({ summary: 'Get a resource by id' })
  async findOne(
    @Param('id') id: string,
    @ParseQuery() query: { populate?: PopulateDto[] },
  ) {
    return this.service.findOne(id, query?.populate);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PoliciesGuard)
  @ApiOperation({ summary: 'Update a resource' })
  async update(@Param('id') id: string, @Body() updateDto: any): Promise<T> {
    try {
      const transformed = this.transformUpdateDto(updateDto);
      const result = await this.service.update(id, transformed);
      if (!result) {
        throw new NotFoundException(`${this.modelName} not found`);
      }
      return result;
    } catch (error) {
      throw error;
    }
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PoliciesGuard)
  @ApiOperation({ summary: 'Delete a resource' })
  async delete(@Param('id') id: string) {
    return this.service.delete(id);
  }

  @Delete()
  @UseGuards(JwtAuthGuard, PoliciesGuard)
  @ApiOperation({ summary: 'Delete multiple resources' })
  async deleteMany(@Body('filter') filter: Record<string, any>) {
    return this.service.deleteMany(filter);
  }
}
