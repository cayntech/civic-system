import { Document, FilterQuery, Model as MongooseModel } from 'mongoose';

export interface PopulateDto {
  path: string;
  select?: string;
  dir?: string;
  populate?: PopulateDto | PopulateDto[];
  strictPopulate?: boolean;
}

export interface PaginateOptions {
  page?: number;
  limit?: number;
  sort?: any;
  populate?: PopulateDto | PopulateDto[];
  [key: string]: any;
}

export interface SearchQuery {
  keyword?: string;
  fields?: string | string[];
}

export interface QueryParams {
  options?: PaginateOptions;
  query?: Record<string, any>;
  search?: SearchQuery;
}

export interface PaginateResult<T> {
  docs: T[];
  totalDocs: number;
  limit: number;
  totalPages: number;
  page?: number;
  pagingCounter: number;
  hasPrevPage: boolean;
  hasNextPage: boolean;
  prevPage?: number | null;
  nextPage?: number | null;
}

export interface PaginateModel<T extends Document> extends MongooseModel<T> {
  paginate(
    query: FilterQuery<T>,
    options: PaginateOptions,
  ): Promise<PaginateResult<T>>;
}
