import type { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user?: any;
}

export interface PublicMetadata {
  isPublic: boolean;
  abilities: any[];
}
