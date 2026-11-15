import { RecipientService } from './recipient.service';

describe('recipient Excel export query', () => {
  it('does not paginate and preserves recipient permissions and filters', async () => {
    const rows = Array.from({ length: 950 }, (_, index) => ({ _id: String(index) }));
    const query = { sort: jest.fn().mockReturnThis(), lean: jest.fn().mockReturnThis(), exec: jest.fn(async () => rows) };
    const model = { find: jest.fn(() => query) };
    const service = new RecipientService(model as any);
    jest.spyOn(service as any, 'getOwnFilter').mockReturnValue({ createdBy: 'user-id' });
    const result = await service.findAllForExport({ options: { page: 3, limit: 10 }, query: { isActive: true }, search: { keyword: 'Hodan', fields: ['location'] } }, {});
    expect(result).toHaveLength(950);
    expect(model.find).toHaveBeenCalledWith({
      isActive: true, createdBy: 'user-id', $or: [{ location: { $regex: 'Hodan', $options: 'i' } }],
    });
  });
});
