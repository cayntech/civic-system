/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../../user/schemas/user.schema';

@Injectable()
export class DashboardService {
    constructor(
        @InjectModel(User.name) private userModel: Model<UserDocument>,
    ) { }

    /**
     * Get dashboard statistics
     */
    async getDashboardStats() {
        // Get total users count
        const totalUsers = await this.userModel.countDocuments().exec();

        // Get active users count
        const activeUsers = await this.userModel
            .countDocuments({ status: 'active' })
            .exec();

        // Get inactive users count
        const inactiveUsers = await this.userModel
            .countDocuments({ status: 'inactive' })
            .exec();

        // Get verified users count
        const verifiedUsers = await this.userModel
            .countDocuments({ isVerified: true })
            .exec();

        // Get users by status
        const usersByStatus = await this.userModel
            .aggregate([
                { $group: { _id: '$status', count: { $sum: 1 } } },
                { $project: { status: '$_id', count: 1, _id: 0 } },
            ])
            .exec();

        // Get recent users (last 10)
        const recentUsers = await this.userModel
            .find()
            .sort({ createdAt: -1 })
            .limit(10)
            .select('firstName lastName email status createdAt')
            .lean()
            .exec();

        return {
            totalUsers,
            activeUsers,
            inactiveUsers,
            verifiedUsers,
            usersByStatus,
            recentUsers,
        };
    }
}
