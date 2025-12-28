import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithToken } from './baseQuery';
import {
    SystemStatus,
    ChartData,
    ContentGrowthData,
    UserDistribution,
    RecentUser,
    RecentLesson,
    RecentQuiz,
    RecentReviews,
    TopLessons,
    EnrollmentStatus,
    EnrollmentDistribution,
    RecentEnrollment,
    TopStudent,
    EnrollmentCompletion,
    CancellationAnalytics,
    PlanPerformance,
    ExpiringSoon,
    FinancialStatus,
    FinancialGrowth,
    RevenueTrends,
    RevenueDistribution,
    RevenueByPlan,
    TopCustomer,
    PaymentAnalytics,
    MonthlyPerformance,
    RevenueForecast,
} from '../../types/dashboard';

export const dashboardApi = createApi({
    reducerPath: 'dashboardApi',
    baseQuery: baseQueryWithToken,
    tagTypes: ['Dashboard'],
    endpoints: (builder) => ({
        // System Dashboard endpoints
        getSystemStatus: builder.query<SystemStatus, void>({
            query: () => '/dashboard/system/status',
            providesTags: [{ type: 'Dashboard', id: 'system-status' }],
        }),

        getUserGrowth: builder.query<ChartData, void>({
            query: () => '/dashboard/system/user-growth',
            providesTags: [{ type: 'Dashboard', id: 'user-growth' }],
        }),

        getContentGrowth: builder.query<ContentGrowthData, void>({
            query: () => '/dashboard/system/content-growth',
            providesTags: [{ type: 'Dashboard', id: 'content-growth' }],
        }),

        getUserDistribution: builder.query<UserDistribution, void>({
            query: () => '/dashboard/system/user-distribution',
            providesTags: [{ type: 'Dashboard', id: 'user-distribution' }],
        }),

        getRecentUsers: builder.query<RecentUser[], void>({
            query: () => '/dashboard/system/recent-users',
            providesTags: [{ type: 'Dashboard', id: 'recent-users' }],
        }),

        getRecentLessons: builder.query<RecentLesson[], void>({
            query: () => '/dashboard/system/recent-lessons',
            providesTags: [{ type: 'Dashboard', id: 'recent-lessons' }],
        }),

        getRecentQuizzes: builder.query<RecentQuiz[], void>({
            query: () => '/dashboard/system/recent-quizzes',
            providesTags: [{ type: 'Dashboard', id: 'recent-quizzes' }],
        }),

        getRecentReviews: builder.query<RecentReviews, void>({
            query: () => '/dashboard/system/recent-reviews',
            providesTags: [{ type: 'Dashboard', id: 'recent-reviews' }],
        }),

        getTopLessons: builder.query<TopLessons, void>({
            query: () => '/dashboard/system/top-lessons',
            providesTags: [{ type: 'Dashboard', id: 'top-lessons' }],
        }),

        // Enrollment Dashboard endpoints
        getEnrollmentStatus: builder.query<EnrollmentStatus, void>({
            query: () => '/dashboard/enrollment/status',
            providesTags: [{ type: 'Dashboard', id: 'enrollment-status' }],
        }),

        getEnrollmentGrowth: builder.query<ChartData, void>({
            query: () => '/dashboard/enrollment/growth',
            providesTags: [{ type: 'Dashboard', id: 'enrollment-growth' }],
        }),

        getEnrollmentTrends: builder.query<ContentGrowthData, void>({
            query: () => '/dashboard/enrollment/trends',
            providesTags: [{ type: 'Dashboard', id: 'enrollment-trends' }],
        }),

        getEnrollmentDistribution: builder.query<EnrollmentDistribution, void>({
            query: () => '/dashboard/enrollment/distribution',
            providesTags: [{ type: 'Dashboard', id: 'enrollment-distribution' }],
        }),

        getEnrollmentsByPlan: builder.query<EnrollmentDistribution, void>({
            query: () => '/dashboard/enrollment/by-plan',
            providesTags: [{ type: 'Dashboard', id: 'enrollments-by-plan' }],
        }),

        getEnrollmentsByLevel: builder.query<EnrollmentDistribution, void>({
            query: () => '/dashboard/enrollment/by-level',
            providesTags: [{ type: 'Dashboard', id: 'enrollments-by-level' }],
        }),

        getEnrollmentsByCurriculum: builder.query<EnrollmentDistribution, void>({
            query: () => '/dashboard/enrollment/by-curriculum',
            providesTags: [{ type: 'Dashboard', id: 'enrollments-by-curriculum' }],
        }),

        getRecentEnrollments: builder.query<RecentEnrollment[], void>({
            query: () => '/dashboard/enrollment/recent-enrollments',
            providesTags: [{ type: 'Dashboard', id: 'recent-enrollments' }],
        }),

        getTopStudents: builder.query<TopStudent[], void>({
            query: () => '/dashboard/enrollment/top-students',
            providesTags: [{ type: 'Dashboard', id: 'top-students' }],
        }),

        getEnrollmentCompletion: builder.query<EnrollmentCompletion, void>({
            query: () => '/dashboard/enrollment/completion',
            providesTags: [{ type: 'Dashboard', id: 'enrollment-completion' }],
        }),

        getCancellationAnalytics: builder.query<CancellationAnalytics, void>({
            query: () => '/dashboard/enrollment/cancellation-analytics',
            providesTags: [{ type: 'Dashboard', id: 'cancellation-analytics' }],
        }),

        getPlanPerformance: builder.query<PlanPerformance[], void>({
            query: () => '/dashboard/enrollment/plan-performance',
            providesTags: [{ type: 'Dashboard', id: 'plan-performance' }],
        }),

        getExpiringSoon: builder.query<ExpiringSoon, void>({
            query: () => '/dashboard/enrollment/expiring-soon',
            providesTags: [{ type: 'Dashboard', id: 'expiring-soon' }],
        }),

        // Financial Dashboard endpoints
        getFinancialStatus: builder.query<FinancialStatus, void>({
            query: () => '/dashboard/financial/status',
            providesTags: [{ type: 'Dashboard', id: 'financial-status' }],
        }),

        getFinancialGrowth: builder.query<FinancialGrowth, void>({
            query: () => '/dashboard/financial/growth',
            providesTags: [{ type: 'Dashboard', id: 'financial-growth' }],
        }),

        getRevenueTrends: builder.query<RevenueTrends, void>({
            query: () => '/dashboard/financial/trends',
            providesTags: [{ type: 'Dashboard', id: 'revenue-trends' }],
        }),

        getRevenueDistribution: builder.query<RevenueDistribution, void>({
            query: () => '/dashboard/financial/distribution',
            providesTags: [{ type: 'Dashboard', id: 'revenue-distribution' }],
        }),

        getRevenueByPlan: builder.query<RevenueByPlan[], void>({
            query: () => '/dashboard/financial/by-plan',
            providesTags: [{ type: 'Dashboard', id: 'revenue-by-plan' }],
        }),

        getTopCustomers: builder.query<TopCustomer[], void>({
            query: () => '/dashboard/financial/top-customers',
            providesTags: [{ type: 'Dashboard', id: 'top-customers' }],
        }),

        getPaymentAnalytics: builder.query<PaymentAnalytics, void>({
            query: () => '/dashboard/financial/payment-analytics',
            providesTags: [{ type: 'Dashboard', id: 'payment-analytics' }],
        }),

        getMonthlyPerformance: builder.query<MonthlyPerformance, void>({
            query: () => '/dashboard/financial/monthly-performance',
            providesTags: [{ type: 'Dashboard', id: 'monthly-performance' }],
        }),

        getRevenueForecast: builder.query<RevenueForecast, void>({
            query: () => '/dashboard/financial/forecast',
            providesTags: [{ type: 'Dashboard', id: 'revenue-forecast' }],
        }),
    }),
});

export const {
    useGetSystemStatusQuery,
    useGetUserGrowthQuery,
    useGetContentGrowthQuery,
    useGetUserDistributionQuery,
    useGetRecentUsersQuery,
    useGetRecentLessonsQuery,
    useGetRecentQuizzesQuery,
    useGetRecentReviewsQuery,
    useGetTopLessonsQuery,
    useGetEnrollmentStatusQuery,
    useGetEnrollmentGrowthQuery,
    useGetEnrollmentTrendsQuery,
    useGetEnrollmentDistributionQuery,
    useGetEnrollmentsByPlanQuery,
    useGetEnrollmentsByLevelQuery,
    useGetEnrollmentsByCurriculumQuery,
    useGetRecentEnrollmentsQuery,
    useGetTopStudentsQuery,
    useGetEnrollmentCompletionQuery,
    useGetCancellationAnalyticsQuery,
    useGetPlanPerformanceQuery,
    useGetExpiringSoonQuery,
    useGetFinancialStatusQuery,
    useGetFinancialGrowthQuery,
    useGetRevenueTrendsQuery,
    useGetRevenueDistributionQuery,
    useGetRevenueByPlanQuery,
    useGetTopCustomersQuery,
    useGetPaymentAnalyticsQuery,
    useGetMonthlyPerformanceQuery,
    useGetRevenueForecastQuery,
} = dashboardApi;
