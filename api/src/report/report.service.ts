import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';


import { User, UserDocument } from '../user/schemas/user.schema';
import {
  UserReportFilterDto,
  UserReportResponseDto
} from './dto';

@Injectable()
export class ReportService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) { }

  /**
   * Generate user report
   */
  async getUserReport(
    filterDto: UserReportFilterDto,
  ): Promise<UserReportResponseDto> {
    // Build query
    const query: any = {};

    // Apply filters
    if (filterDto.role && filterDto.role.length > 0) {
      query.role = { $in: filterDto.role.map((id) => new Types.ObjectId(id)) };
    }

    if (filterDto.status && filterDto.status.length > 0) {
      query.status = { $in: filterDto.status };
    }

    if (filterDto.curriculum && filterDto.curriculum.length > 0) {
      query.curriculum = {
        $in: filterDto.curriculum.map((id) => new Types.ObjectId(id)),
      };
    }

    if (filterDto.level && filterDto.level.length > 0) {
      query.level = {
        $in: filterDto.level.map((id) => new Types.ObjectId(id)),
      };
    }

    if (filterDto.isVerified !== undefined) {
      query.isVerified = filterDto.isVerified === 'true';
    }

    if (filterDto.startDate || filterDto.endDate) {
      query.createdAt = {};
      if (filterDto.startDate) {
        query.createdAt.$gte = new Date(filterDto.startDate);
      }
      if (filterDto.endDate) {
        query.createdAt.$lte = new Date(filterDto.endDate);
      }
    }

    // Execute paginated query
    const page = filterDto.page || 1;
    const limit = filterDto.limit || 10;
    const skip = (page - 1) * limit;

    const [users, totalCount] = await Promise.all([
      this.userModel
        .find(query)
        .populate('role', 'name')
        .populate('curriculum', 'name code')
        .populate('level', 'name')
        .populate('class', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.userModel.countDocuments(query).exec(),
    ]);

    const totalPages = Math.ceil(totalCount / limit);

    // Generate summary
    const summary = await this.generateUserSummary(query);

    return {
      totalCount,
      page,
      limit,
      totalPages,
      data: users.map((user: any) => ({
        _id: user._id.toString(),
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role
          ? {
            _id: user.role._id.toString(),
            name: user.role.name,
          }
          : undefined,
        status: user.status,
        isVerified: user.isVerified,
        curriculum: user.curriculum
          ? {
            _id: user.curriculum._id.toString(),
            name: user.curriculum.name,
            code: user.curriculum.code,
          }
          : undefined,
        level: user.level
          ? {
            _id: user.level._id.toString(),
            name: user.level.name,
          }
          : undefined,
        class: user.class
          ? {
            _id: user.class._id.toString(),
            name: user.class.name,
          }
          : undefined,
        createdAt: user.createdAt.toISOString(),
      })),
      summary,
    };
  }

  /**
   * Generate user summary statistics
   */
  private async generateUserSummary(baseQuery: any): Promise<any> {
    const totalUsers = await this.userModel.countDocuments(baseQuery).exec();

    // Status counts
    const statusCounts = await this.userModel
      .aggregate([
        { $match: baseQuery },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ])
      .exec();

    const activeUsers =
      statusCounts.find((s) => s._id === 'active')?.count || 0;
    const inactiveUsers =
      statusCounts.find((s) => s._id === 'inactive')?.count || 0;
    const suspendedUsers =
      statusCounts.find((s) => s._id === 'suspended')?.count || 0;

    // Verification counts
    const verifiedUsers = await this.userModel
      .countDocuments({ ...baseQuery, isVerified: true })
      .exec();
    const unverifiedUsers = await this.userModel
      .countDocuments({ ...baseQuery, isVerified: false })
      .exec();

    // By role
    const roleCounts = await this.userModel
      .aggregate([
        { $match: baseQuery },
        { $group: { _id: '$role', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'roles',
            localField: '_id',
            foreignField: '_id',
            as: 'roleInfo',
          },
        },
        { $unwind: { path: '$roleInfo', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            roleId: { $toString: '$_id' },
            roleName: '$roleInfo.name',
            count: 1,
          },
        },
      ])
      .exec();

    // By curriculum
    const curriculumCounts = await this.userModel
      .aggregate([
        { $match: { ...baseQuery, curriculum: { $ne: null } } },
        { $group: { _id: '$curriculum', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'curricula',
            localField: '_id',
            foreignField: '_id',
            as: 'curriculumInfo',
          },
        },
        {
          $unwind: {
            path: '$curriculumInfo',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            curriculumId: { $toString: '$_id' },
            curriculumName: '$curriculumInfo.name',
            count: 1,
          },
        },
      ])
      .exec();

    // By level
    const levelCounts = await this.userModel
      .aggregate([
        { $match: { ...baseQuery, level: { $ne: null } } },
        { $group: { _id: '$level', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'levels',
            localField: '_id',
            foreignField: '_id',
            as: 'levelInfo',
          },
        },
        { $unwind: { path: '$levelInfo', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            levelId: { $toString: '$_id' },
            levelName: '$levelInfo.name',
            count: 1,
          },
        },
      ])
      .exec();

    const statusStats = statusCounts.map((item) => ({
      status: item._id,
      count: item.count,
      percentage: (item.count / totalUsers) * 100,
    }));

    return {
      totalUsers,
      activeUsers,
      inactiveUsers,
      suspendedUsers,
      verifiedUsers,
      unverifiedUsers,
      byRole: roleCounts,
      byStatus: statusStats,
      byCurriculum: curriculumCounts,
      byLevel: levelCounts,
    };
  }
}
