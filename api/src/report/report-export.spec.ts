import { ReportService } from './report.service';

jest.mock('../user/schemas/user.schema', () => ({ User: class User {} }));
jest.mock('../campaign/schemas/campaign.schema', () => ({ Campaign: class Campaign {} }));
jest.mock('../recipient/schemas/recipient.schema', () => ({ Recipient: class Recipient {} }));
jest.mock('../sms-message/schemas/sms-message.schema', () => ({ SmsMessage: class SmsMessage {} }));
jest.mock('../sms-delivery-log/schemas/sms-delivery-log.schema', () => ({ SmsDeliveryLog: class SmsDeliveryLog {} }));
jest.mock('../feedback-response/schemas/feedback-response.schema', () => ({ FeedbackResponse: class FeedbackResponse {} }));

function modelWithRows(count: number) {
  let skip = 0, limit = 0;
  const rows = Array.from({ length: count }, (_, index) => ({ _id: String(index) }));
  const query = {
    populate: jest.fn().mockReturnThis(), sort: jest.fn().mockReturnThis(), lean: jest.fn().mockReturnThis(),
    skip: jest.fn((value: number) => { skip = value; return query; }),
    limit: jest.fn((value: number) => { limit = value; return query; }),
    exec: jest.fn(async () => rows.slice(skip, limit ? skip + limit : undefined)),
  };
  return { query, find: jest.fn((_filter: any) => query), countDocuments: jest.fn(async () => count) };
}

describe('report exports ignore pagination', () => {
  it('exports all SMS rows above 10,000 while normal requests stay paginated', async () => {
    const model = modelWithRows(33506);
    const service = new ReportService(null!, null!, null!, null!, model as any, null!);
    jest.spyOn(service as any, 'generateSmsSummary').mockResolvedValue({});
    const filters = { page: 3, limit: 10, status: ['delivered'], startDate: '2026-09-01' };
    const exported = await service.getSmsReport(filters, true);
    expect(exported.data).toHaveLength(33506);
    expect(model.find).toHaveBeenCalledWith({ deliveryStatus: { $in: ['delivered'] }, createdAt: { $gte: new Date('2026-09-01') } });
    const page = await service.getSmsReport(filters);
    expect(page.data).toHaveLength(10);
    expect((page.data[0] as any)._id).toBe('20');
  });

  it('exports every feedback row and retains risk and campaign filters', async () => {
    const model = modelWithRows(1005);
    const service = new ReportService(null!, null!, null!, null!, null!, model as any);
    jest.spyOn(service as any, 'generateFeedbackSummary').mockResolvedValue({});
    const campaign = '699abc0dc57bf3b52385afb2';
    const result = await service.getFeedbackReport({ page: 10, limit: 7, campaigns: [campaign], riskLevels: ['flagged'] }, true);
    expect(result.data).toHaveLength(1005);
    const filter = model.find.mock.calls[0][0] as any;
    expect(filter.riskLevel).toEqual({ $in: ['flagged'] });
    expect(String(filter.campaign.$in[0])).toBe(campaign);
    expect(model.query.limit).toHaveBeenCalledWith(0);
  });
});
