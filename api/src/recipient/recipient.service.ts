import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel } from 'mongoose';
import { BaseService } from '../common/services/base.service';
import { Recipient, RecipientDocument } from './schemas/recipient.schema';
import { normalizePhoneNumber } from '../sms/utils/phone-number.util';
import { PhoneFormat } from '../sms/enums';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { BulkUploadResponseDto } from './dto/bulk-upload-response.dto';
import {
  buildBulkUploadResponse,
  parseExcelRows,
  validateExcelFile,
  validateParsedRows,
} from './utils/recipient-bulk-upload.util';

@Injectable()
export class RecipientService extends BaseService<RecipientDocument> {
    constructor(
        @InjectModel(Recipient.name)
        private recipientModel: Model<RecipientDocument> & PaginateModel<RecipientDocument>,
    ) {
        super(recipientModel, Recipient.name);
    }

    async findAllForExport(params: PaginationQueryDto, user: any) {
        const filter = {
            ...params.query,
            ...this.constructSearchCriteria(params.search?.keyword, params.search?.fields),
            ...this.getOwnFilter(user),
        };
        return this.recipientModel.find(filter).sort(params.options?.sort || { createdAt: -1, _id: -1 }).lean().exec();
    }

    override async create(createDto: any, user: any): Promise<RecipientDocument> {
        const normalizedPhone = normalizePhoneNumber(createDto.phoneNumber, PhoneFormat.E164);

        if (!normalizedPhone) {
            throw new BadRequestException('Invalid Somali phone number format. Please provide a valid number.');
        }

        createDto.phoneNumber = normalizedPhone;
        return super.create(createDto, user);
    }

    override async update(id: string, updateDto: any): Promise<RecipientDocument> {
        if (updateDto.phoneNumber) {
            const normalizedPhone = normalizePhoneNumber(updateDto.phoneNumber, PhoneFormat.E164);

            if (!normalizedPhone) {
                throw new BadRequestException('Invalid Somali phone number format. Please provide a valid number.');
            }

            updateDto.phoneNumber = normalizedPhone;
        }
        return super.update(id, updateDto);
    }

    async toggleOptInStatus(id: string): Promise<RecipientDocument> {
        const recipient = await this.findOne(id);
        return this.update(id, { optInStatus: !recipient.optInStatus } as any);
    }

    async toggleIsActive(id: string): Promise<RecipientDocument> {
        const recipient = await this.findOne(id);
        return this.update(id, { isActive: !recipient.isActive } as any);
    }

    async findByPhoneNumber(phoneNumber: string): Promise<RecipientDocument | null> {
        const normalizedPhone = normalizePhoneNumber(phoneNumber, PhoneFormat.E164);
        return this.recipientModel.findOne({ phoneNumber: normalizedPhone || phoneNumber }).exec();
    }

    async bulkUploadFromExcel(file: Express.Multer.File): Promise<BulkUploadResponseDto> {
        validateExcelFile(file);

        const parsedRows = parseExcelRows(file.buffer);
        const totalRows = parsedRows.length;

        const {
            validRows: initiallyValidRows,
            errors,
            duplicates,
            invalidRows,
        } = validateParsedRows(parsedRows);

        let duplicateCount = duplicates;
        let invalidCount = invalidRows;

        if (initiallyValidRows.length === 0) {
            return buildBulkUploadResponse(totalRows, 0, duplicateCount, invalidCount, errors);
        }

        const phoneNumbers = initiallyValidRows.map((row) => row.doc.phoneNumber);
        const existingRecipients = await this.recipientModel
            .find({ phoneNumber: { $in: phoneNumbers } })
            .select('phoneNumber')
            .lean()
            .exec();

        const existingPhoneSet = new Set(existingRecipients.map((r) => r.phoneNumber));

        const rowsToInsert = initiallyValidRows.filter((row) => {
            if (existingPhoneSet.has(row.doc.phoneNumber)) {
                duplicateCount++;
                errors.push({
                    row: row.excelRow,
                    phone_number: row.phoneDisplay,
                    error: 'Phone number already exists',
                });
                return false;
            }
            return true;
        });

        if (rowsToInsert.length === 0) {
            return buildBulkUploadResponse(totalRows, 0, duplicateCount, invalidCount, errors);
        }

        const docs = rowsToInsert.map((row) => ({ ...row.doc }));

        let inserted = 0;

        try {
            const result = await this.recipientModel.insertMany(docs, { ordered: false });
            inserted = result.length;
        } catch (error: any) {
            if (error?.code === 11000 && Array.isArray(error.writeErrors)) {
                const failedIndexes = new Set<number>(
                    error.writeErrors.map((writeError: any) => writeError.index as number),
                );
                inserted = docs.length - failedIndexes.size;

                failedIndexes.forEach((index) => {
                    const failedRow = rowsToInsert[index];
                    if (!failedRow) {
                        return;
                    }

                    duplicateCount++;
                    errors.push({
                        row: failedRow.excelRow,
                        phone_number: failedRow.phoneDisplay,
                        error: 'Phone number already exists',
                    });
                });
            } else if (error?.insertedDocs?.length) {
                inserted = error.insertedDocs.length;
            } else {
                throw new BadRequestException(
                    error?.message || 'Failed to insert recipients from Excel file.',
                );
            }
        }

        return buildBulkUploadResponse(totalRows, inserted, duplicateCount, invalidCount, errors);
    }
}
