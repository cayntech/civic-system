import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BaseService } from './base.service';
import { Model } from 'mongoose';

// Mock model for testing
class MockModel {
  paginate = jest.fn();
  findById = jest.fn();
  findOne = jest.fn();
  find = jest.fn();
  countDocuments = jest.fn();
  findByIdAndUpdate = jest.fn();
  findByIdAndDelete = jest.fn();
  deleteMany = jest.fn();
  updateMany = jest.fn();
  insertMany = jest.fn();
}

describe('BaseService - getOwnFilter', () => {
  let service: BaseService<any>;
  let mockModel: MockModel;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        {
          provide: getModelToken('TestModel'),
          useValue: new MockModel(),
        },
        {
          provide: BaseService,
          useFactory: (model) => new BaseService(model, 'TestModel'),
          inject: [getModelToken('TestModel')],
        },
      ],
    }).compile();

    service = module.get<BaseService<any>>(BaseService);
    mockModel = module.get<MockModel>(getModelToken('TestModel'));
  });

  it('should return empty filter when no user provided', () => {
    const result = service['getOwnFilter'](null);
    expect(result).toEqual({});
  });

  it('should return empty filter when user has no ability', () => {
    const user = { _id: 'user123' };
    const result = service['getOwnFilter'](user);
    expect(result).toEqual({});
  });

  it('should return empty filter when user has global read permission', () => {
    const user = {
      _id: 'user123',
      role: {
        ability: [
          {
            action: 'read',
            subject: 'TestModel',
            condition: undefined, // Global permission
          },
        ],
      },
    };
    const result = service['getOwnFilter'](user);
    expect(result).toEqual({});
  });

  it('should return empty filter when user has global read permission (no condition)', () => {
    const user = {
      _id: 'user123',
      role: {
        ability: [
          {
            action: 'read',
            subject: 'TestModel',
            // No condition property
          },
        ],
      },
    };
    const result = service['getOwnFilter'](user);
    expect(result).toEqual({});
  });

  it('should return createdBy filter when user has only own read permission', () => {
    const user = {
      _id: 'user123',
      role: {
        ability: [
          {
            action: 'read',
            subject: 'TestModel',
            condition: { own: true },
          },
        ],
      },
    };
    const result = service['getOwnFilter'](user);
    expect(result).toEqual({ createdBy: 'user123' });
  });

  it('should return createdBy filter when user has only own read permission (using id instead of _id)', () => {
    const user = {
      id: 'user123',
      role: {
        ability: [
          {
            action: 'read',
            subject: 'TestModel',
            condition: { own: true },
          },
        ],
      },
    };
    const result = service['getOwnFilter'](user);
    expect(result).toEqual({ createdBy: 'user123' });
  });

  it('should return empty filter when user has both global and own permissions', () => {
    const user = {
      _id: 'user123',
      role: {
        ability: [
          {
            action: 'read',
            subject: 'TestModel',
            condition: undefined, // Global permission
          },
          {
            action: 'read',
            subject: 'TestModel',
            condition: { own: true }, // Own permission
          },
        ],
      },
    };
    const result = service['getOwnFilter'](user);
    expect(result).toEqual({});
  });

  it('should return empty filter when user has no read permissions', () => {
    const user = {
      _id: 'user123',
      role: {
        ability: [
          {
            action: 'create',
            subject: 'TestModel',
          },
        ],
      },
    };
    const result = service['getOwnFilter'](user);
    expect(result).toEqual({});
  });

  it('should return empty filter when user has read permission for different subject', () => {
    const user = {
      _id: 'user123',
      role: {
        ability: [
          {
            action: 'read',
            subject: 'OtherModel',
            condition: { own: true },
          },
        ],
      },
    };
    const result = service['getOwnFilter'](user);
    expect(result).toEqual({});
  });
});
