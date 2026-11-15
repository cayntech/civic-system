import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, UploadedFiles, UseGuards } from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CheckPolicies, PoliciesGuard } from '../common/casl/guards/policy.guard';
import { BaseController } from '../common/controllers/base.controller';
import { ParseQuery } from '../common/decorators/parse-query.decorator';
import { User } from '../common/decorators/user.decorator';
import { PaginationQueryDto, PopulateDto } from '../common/dto/pagination-query.dto';
import { BulkDeleteDto } from '../common/dto/bulk-delete.dto';
import { UploadFile } from '../utils/upload-file.decorator';
import {
    BULK_UPLOAD_ALLOWED_EXTENSIONS,
    BULK_UPLOAD_MAX_FILE_SIZE_BYTES,
} from './constants/bulk-upload.constants';
import { BulkUploadResponseDto } from './dto/bulk-upload-response.dto';
import { CreateRecipientDto } from './dto/create-recipient.dto';
import { UpdateRecipientDto } from './dto/update-recipient.dto';
import {
    CreateRecipientPolicy,
    DeleteRecipientPolicy,
    ReadRecipientPolicy,
    UpdateRecipientPolicy,
} from './policies/recipient.policy';
import { RecipientService } from './recipient.service';
import { RecipientDocument } from './schemas/recipient.schema';
import { excelFile, formatExportDate } from '../common/utils/excel-export';

@ApiTags('Recipients')
@Controller('recipients')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class RecipientController extends BaseController<RecipientDocument> {
    constructor(private readonly recipientService: RecipientService) {
        super(recipientService, 'Recipient');
    }

    @Post()
    @CheckPolicies(CreateRecipientPolicy)
    async create(@Body() createRecipientDto: CreateRecipientDto, @User() user: any) {
        return super.create(createRecipientDto, user);
    }

    @Post('bulk-upload')
    @CheckPolicies(CreateRecipientPolicy)
    @ApiOperation({ summary: 'Bulk upload recipients from Excel file' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                },
            },
            required: ['file'],
        },
    })
    @UploadFile([{ name: 'file', maxCount: 1 }], {
        limits: { fileSize: BULK_UPLOAD_MAX_FILE_SIZE_BYTES },
        fileFilter: (_req, file, callback) => {
            const extension = file.originalname
                .slice(file.originalname.lastIndexOf('.'))
                .toLowerCase();

            if (!BULK_UPLOAD_ALLOWED_EXTENSIONS.includes(extension as (typeof BULK_UPLOAD_ALLOWED_EXTENSIONS)[number])) {
                callback(new Error('Only .xlsx and .xls files are allowed.'), false);
                return;
            }

            callback(null, true);
        },
    })
    async bulkUpload(
        @UploadedFiles() files: { file?: Express.Multer.File[] },
    ): Promise<BulkUploadResponseDto> {
        const file = files?.file?.[0];
        if (!file) {
            throw new BadRequestException('No file uploaded. Please select an Excel file.');
        }
        return this.recipientService.bulkUploadFromExcel(file);
    }

    @Get()
    @CheckPolicies(ReadRecipientPolicy)
    async findAll(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return super.findAll(query, user);
    }

    @Get('search')
    @CheckPolicies(ReadRecipientPolicy)
    async search(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        return super.search(query, user);
    }

    @Get('export')
    @CheckPolicies(ReadRecipientPolicy)
    @ApiOperation({ summary: 'Download all matching recipients as Excel' })
    async exportExcel(@ParseQuery() query: PaginationQueryDto, @User() user: any) {
        const rows = await this.recipientService.findAllForExport(query, user);
        return excelFile('Recipients', 'Recipients', [
            'Name', 'Phone Number', 'Location', 'Age', 'Gender', 'Opt In Status', 'Status',
            'Registered At (EAT)', 'Created At (EAT)',
        ], rows.map((row: any) => [
            row.name || '', row.phoneNumber || '', row.location || '', row.age ?? '', row.gender || '',
            row.optInStatus ? 'Opted In' : 'Opted Out', row.isActive ? 'Active' : 'Inactive',
            formatExportDate(row.registeredAt), formatExportDate(row.createdAt),
        ]));
    }

    @Get(':id')
    @CheckPolicies(ReadRecipientPolicy)
    async findOne(
        @Param('id') id: string,
        @ParseQuery() query: { populate?: PopulateDto[] },
    ) {
        return super.findOne(id, query);
    }

    @Patch(':id')
    @CheckPolicies(UpdateRecipientPolicy)
    async update(
        @Param('id') id: string,
        @Body() updateRecipientDto: UpdateRecipientDto,
    ) {
        return super.update(id, updateRecipientDto);
    }

    @Delete(':id')
    @CheckPolicies(DeleteRecipientPolicy)
    async delete(@Param('id') id: string) {
        return super.delete(id);
    }

    @Delete()
    @CheckPolicies(DeleteRecipientPolicy)
    async deleteMany(@Body('filter') filter: Record<string, any>) {
        return super.deleteMany(filter);
    }

    @Delete('bulk/delete')
    @CheckPolicies(DeleteRecipientPolicy)
    @ApiOperation({ summary: 'Delete multiple recipients' })
    async bulkDelete(@Body() bulkDeleteDto: BulkDeleteDto) {
        const { ids } = bulkDeleteDto;
        const deletedIds: string[] = [];
        const notFoundIds: string[] = [];

        for (const id of ids) {
            try {
                await this.recipientService.delete(id);
                deletedIds.push(id);
            } catch (error) {
                if (error.message?.includes('not found')) {
                    notFoundIds.push(id);
                } else {
                    throw error;
                }
            }
        }

        return {
            deletedCount: deletedIds.length,
            deletedIds,
            notFoundIds,
        };
    }

    @ApiOperation({ summary: 'Toggle recipient opt-in status' })
    @Patch(':id/toggle-opt-in')
    @CheckPolicies(UpdateRecipientPolicy)
    async toggleOptIn(@Param('id') id: string) {
        return this.recipientService.toggleOptInStatus(id);
    }

    @ApiOperation({ summary: 'Toggle recipient active status' })
    @Patch(':id/toggle-status')
    @CheckPolicies(UpdateRecipientPolicy)
    async toggleStatus(@Param('id') id: string) {
        return this.recipientService.toggleIsActive(id);
    }
}
