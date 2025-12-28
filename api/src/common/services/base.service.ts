/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { NotFoundException } from '@nestjs/common';
import {
  Document,
  FilterQuery,
  Model as MongooseModel,
  PopulateOptions,
} from 'mongoose';
import {
  PaginateModel,
  PaginateResult,
  QueryParams,
} from '../types/pagination.types';

export class BaseService<T extends Document> {
  constructor(
    protected readonly model: MongooseModel<T>,
    protected readonly modelName: string,
  ) {}

  protected isPaginateModel(
    model: MongooseModel<T>,
  ): model is PaginateModel<T> {
    return (model as PaginateModel<T>).paginate !== undefined;
  }

  protected constructSearchCriteria(
    keyword?: string,
    fields?: string | string[],
  ): Record<string, any> {
    if (!keyword || !fields || fields.length === 0) {
      return {};
    }

    const searchFields = Array.isArray(fields) ? fields : [fields];
    return {
      $or: searchFields.map((field) => ({
        [field]: { $regex: keyword, $options: 'i' },
      })),
    };
  }

  async create(createDto: Partial<T>, user: any): Promise<T> {
    try {
      // Handle both _id and id properties (lean() sometimes converts _id to id)
      const userId = user?._id || user?.id || null;

      const created = new this.model({
        ...createDto,
        createdBy: userId,
      });
      return created.save();
    } catch (error) {
      throw error;
    }
  }

  async createMany(createDtos: Partial<T>[], userId: string): Promise<T[]> {
    try {
      const dtos = createDtos.map((dto) => ({
        ...dto,
        createdBy: userId,
      }));
      const docs = await this.model.insertMany(dtos);
      return (Array.isArray(docs) ? docs : [docs]) as unknown as T[];
    } catch (error) {
      throw error;
    }
  }

  async findAll(
    queryParams: QueryParams,
    user?: any,
  ): Promise<PaginateResult<T>> {
    try {
      if (!this.isPaginateModel(this.model)) {
        throw new Error('Model does not support pagination.');
      }

      const {
        options = { page: 1, limit: 10 },
        query = {},
        search = {},
      } = queryParams;

      if (search && search.keyword) {
        options.page = 1;
      }

      // Construct search criteria if search keyword and fields are provided
      const searchCriteria = this.constructSearchCriteria(
        search.keyword,
        search.fields,
      );

      // Check if user has "own" condition for read permission
      const ownFilter = this.getOwnFilter(user);

      // Merge the search criteria with the provided query and own filter
      const combinedQuery = { ...query, ...searchCriteria, ...ownFilter };

      // Set default sort by createdAt if not provided
      if (!options.sort) {
        options.sort = { createdAt: -1 };
      }

      // Execute the paginate function with lean to avoid full doc hydration
      const paginateOptions: any = {
        ...options,
        lean: true,
        leanWithId: false,
      };
      return this.model.paginate(
        combinedQuery as FilterQuery<T>,
        paginateOptions,
      );
    } catch (error) {
      throw error;
    }
  }

  async findOne(
    id: string,
    populate?: PopulateOptions | (string | PopulateOptions)[],
  ): Promise<T> {
    try {
      const query = this.model.findById(id);
      if (populate) {
        query.populate(populate);
      }

      const found = await query.exec();
      if (!found) {
        throw new NotFoundException(
          `${this.modelName} with id ${id} not found`,
        );
      }

      return found;
    } catch (error) {
      throw error;
    }
  }

  async findOneBy(
    filter: FilterQuery<T>,
    populate?: PopulateOptions | (string | PopulateOptions)[],
  ): Promise<T | null> {
    try {
      const query = this.model.findOne(filter);
      if (populate) {
        query.populate(populate);
      }
      return query.exec();
    } catch (error) {
      throw error;
    }
  }

  async findBy(filter: FilterQuery<T>): Promise<T[]> {
    try {
      return this.model.find(filter);
    } catch (error) {
      throw error;
    }
  }

  async search(
    searchDto: {
      keyword: string;
      fields: string[];
      limit?: number;
    },
    user?: any,
  ): Promise<PaginateResult<T>> {
    try {
      if (!this.isPaginateModel(this.model)) {
        throw new Error('Model does not support pagination.');
      }

      const { keyword, fields, limit = 10 } = searchDto;

      if (!fields || !Array.isArray(fields) || fields.length === 0) {
        throw new Error('Fields are required and should be a non-empty array');
      }

      const searchCriteria = this.constructSearchCriteria(keyword, fields);

      // Check if user has "own" condition for read permission
      const ownFilter = this.getOwnFilter(user);

      // Merge search criteria with own filter
      const combinedQuery = { ...searchCriteria, ...ownFilter };

      const options: any = {
        page: 1,
        limit,
        sort: { createdAt: -1 },
        lean: true,
        leanWithId: false,
      };

      return this.model.paginate(combinedQuery as FilterQuery<T>, options);
    } catch (error) {
      throw error;
    }
  }

  async update(id: string, updateDto: Partial<T>): Promise<T> {
    try {
      const updated = await this.model.findByIdAndUpdate(id, updateDto, {
        new: true,
        runValidators: true,
      });
      if (!updated) {
        throw new NotFoundException(
          `${this.modelName} with id ${id} not found`,
        );
      }
      return updated;
    } catch (error) {
      throw error;
    }
  }

  async delete(id: string): Promise<T> {
    try {
      const deleted = await this.model.findByIdAndDelete(id);
      if (!deleted) {
        throw new NotFoundException(
          `${this.modelName} with id ${id} not found`,
        );
      }
      return deleted;
    } catch (error) {
      throw error;
    }
  }

  async deleteMany(filter: FilterQuery<T>): Promise<{ deletedCount: number }> {
    try {
      const result = await this.model.deleteMany(filter);
      return { deletedCount: result.deletedCount || 0 };
    } catch (error) {
      throw error;
    }
  }

  async exists(filter: FilterQuery<T>): Promise<boolean> {
    try {
      const count = await this.model.countDocuments(filter);
      return count > 0;
    } catch (error) {
      throw error;
    }
  }

  async count(filter: FilterQuery<T> = {}): Promise<number> {
    try {
      return this.model.countDocuments(filter);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get filter for "own" condition based on user permissions
   *
   * This method checks if the user has read permissions with "own: true" condition
   * for the current model. If so, it returns a filter that restricts results to
   * only records where createdBy matches the current user's ID.
   *
   * @param user - The authenticated user (containing role.ability)
   * @returns Filter object for own records or empty object
   *
   * @example
   * // If user has permission: { action: 'read', subject: 'User', condition: { own: true } }
   * // This will return: { createdBy: 'user123' }
   * // Which filters results to only show users created by the current user
   */
  protected getOwnFilter(user?: any): Record<string, any> {
    if (!user || !user.role?.ability) {
      return {};
    }

    const abilityRules = user.role.ability;

    // Check if user has read permission with "own" condition for this model
    const hasOwnReadPermission = abilityRules.some(
      (rule: any) =>
        rule.action === 'read' &&
        rule.subject === this.modelName &&
        rule.condition?.own === true,
    );

    // Check if user has global read permission (without own condition)
    const hasGlobalReadPermission = abilityRules.some(
      (rule: any) =>
        rule.action === 'read' &&
        rule.subject === this.modelName &&
        (!rule.condition || rule.condition.own !== true),
    );

    // If user has global read permission, no filtering needed
    if (hasGlobalReadPermission) {
      return {};
    }

    // If user only has own read permission, filter by createdBy
    if (hasOwnReadPermission) {
      const userId = user._id || user.id;
      return {
        $or: [{ createdBy: userId }, { assignedTo: userId }],
      };
    }

    return {};
  }

  async updateMany(
    filter: FilterQuery<T>,
    updateDto: Partial<T>,
  ): Promise<{ modifiedCount: number }> {
    try {
      const result = await this.model.updateMany(filter, updateDto, {
        runValidators: true,
      });
      return { modifiedCount: result.modifiedCount || 0 };
    } catch (error) {
      throw error;
    }
  }
}
