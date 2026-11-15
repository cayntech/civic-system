import { SmsDashboardService } from './sms-dashboard.service';

// Keep date aggregation tests independent of schema decorator initialization.
jest.mock('../../campaign/schemas/campaign.schema', () => ({ Campaign: class Campaign {} }));
jest.mock('../../sms-message/schemas/sms-message.schema', () => ({ SmsMessage: class SmsMessage {} }));
jest.mock('../../sms-delivery-log/schemas/sms-delivery-log.schema', () => ({ SmsDeliveryLog: class SmsDeliveryLog {} }));
jest.mock('../../feedback-response/schemas/feedback-response.schema', () => ({ FeedbackResponse: class FeedbackResponse {} }));
jest.mock('../../auto-reply-rule/schemas/auto-reply-rule.schema', () => ({ AutoReplyRule: class AutoReplyRule {} }));

describe('SMS dashboard monthly dates', () => {
    afterEach(() => jest.useRealTimers());

    it.each([
        ['2026-03-31T12:00:00Z', 'Apr 2025', 'Mar 2026', '2025-03-31T21:00:00.000Z'],
        ['2026-11-30T22:00:00Z', 'Jan 2026', 'Dec 2026', '2025-12-31T21:00:00.000Z'],
    ])('uses consecutive Mogadishu months at %s', async (now, first, last, start) => {
        jest.useFakeTimers().setSystemTime(new Date(now));
        const model = { aggregate: jest.fn().mockResolvedValue([]) };
        const service = new SmsDashboardService(null!, null!, null!, null!, null!);
        const result = await (service as any).getMonthlyTrendFiltered(model, 'createdAt');
        expect(result.labels).toHaveLength(12);
        expect(new Set(result.labels).size).toBe(12);
        expect(result.labels[0]).toBe(first);
        expect(result.labels[11]).toBe(last);
        expect(model.aggregate.mock.calls[0][0][0].$match.createdAt).toEqual({
            $gte: new Date(start), $lte: new Date(now),
        });
        expect(model.aggregate.mock.calls[0][0][1].$group._id.month.$month.timezone)
            .toBe('Africa/Mogadishu');
    });
});
