import { ApiProperty } from '@nestjs/swagger';

export class BulkUploadErrorDto {
  @ApiProperty({ example: 5 })
  row: number;

  @ApiProperty({ example: '061234' })
  phone_number: string;

  @ApiProperty({ example: 'Invalid phone number' })
  error: string;
}

export class BulkUploadSummaryDto {
  @ApiProperty({ example: 100 })
  total_rows: number;

  @ApiProperty({ example: 82 })
  inserted: number;

  @ApiProperty({ example: 18 })
  skipped: number;

  @ApiProperty({ example: 10 })
  duplicates: number;

  @ApiProperty({ example: 8 })
  invalid_rows: number;
}

export class BulkUploadResponseDto {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Bulk upload completed' })
  message: string;

  @ApiProperty({ type: BulkUploadSummaryDto })
  summary: BulkUploadSummaryDto;

  @ApiProperty({ type: [BulkUploadErrorDto] })
  errors: BulkUploadErrorDto[];
}
