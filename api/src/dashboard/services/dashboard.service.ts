/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../../user/schemas/user.schema';

@Injectable()
export class SystemDashboardService {
    constructor(
        @InjectModel(User.name)
        private userModel: Model<UserDocument>,
    ) { }

    /**
     * Get system status overview
     */
    async getSystemStatus(user: any) {
        const [totalUsers, activeUsers, inactiveUsers, verifiedUsers] =
            await Promise.all([
                this.userModel.countDocuments(),
                this.userModel.countDocuments({ status: 'active' }),
                this.userModel.countDocuments({ status: 'inactive' }),
                this.userModel.countDocuments({ isVerified: true }),
            ]);

        return {
            users: {
                total: totalUsers,
                active: activeUsers,
                inactive: inactiveUsers,
                verified: verifiedUsers,
            },
        };
    }

    /**
     * Get users growth (last 12 months)
     */
    async getUserGrowth(user: any) {
        return this.getMonthlyTrend(this.userModel, 'createdAt', 12);
    }

    /**
     * Get users distribution by status
     */
    async getUserDistribution(user: any) {
        const distribution = await this.userModel.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 },
                },
            },
            {
                $sort: { count: -1 },
            },
        ]);

        return {
            labels: distribution.map((d) => d._id || 'Unknown'),
            data: distribution.map((d) => d.count),
        };
    }

    /**
     * Get recent users
     */
    async getRecentUsers(user: any) {
        return this.userModel
            .find()
            .select('firstName lastName email status createdAt')
            .sort({ createdAt: -1 })
            .limit(10)
            .lean()
            .exec();
    }

    /**
     * Private helper for monthly trends
     */
    private async getMonthlyTrend(
        model: any,
        dateField: string,
        months: number = 12,
    ) {
        const now = new Date();
        const startDate = new Date(now);
        startDate.setMonth(now.getMonth() - (months - 1));
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);

        const result = await model.aggregate([
            {
                $match: {
                    [dateField]: { $gte: startDate },
                },
            },
            {
                $group: {
                    _id: {
                        year: { $year: `$${dateField}` },
                        month: { $month: `$${dateField}` },
                    },
                    count: { $sum: 1 },
                },
            },
            {
                $sort: { '_id.year': 1, '_id.month': 1 },
            },
        ]);

        const labels: string[] = [];
        const data: number[] = [];

        for (let i = months - 1; i >= 0; i--) {
            const date = new Date(now);
            date.setMonth(now.getMonth() - i);

            const monthNames = [
                'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
            ];
            const label = `${monthNames[date.getMonth()]} ${date.getFullYear()}`;
            labels.push(label);

            const monthData = result.find(
                (r) =>
                    r._id.year === date.getFullYear() &&
                    r._id.month === date.getMonth() + 1,
            );
            data.push(monthData ? monthData.count : 0);
        }

        return { labels, data };
    }
}
