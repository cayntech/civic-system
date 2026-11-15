import { Controller, Get, HttpStatus, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  CheckPolicies,
  PoliciesGuard,
} from '../common/casl/guards/policy.guard';
import {
  UserReportFilterDto,
  UserReportResponseDto,
  CampaignReportFilterDto,
  CampaignReportResponseDto,
  SmsReportFilterDto,
  SmsReportResponseDto,
  FeedbackReportFilterDto,
  FeedbackReportResponseDto,
  RecipientReportFilterDto,
  RecipientReportResponseDto,
} from './dto';
import { ReadReportPolicy } from './policies/report.policy';
import { ReportService } from './report.service';
import { excelFile, formatExportDate } from '../common/utils/excel-export';

@ApiTags('Reports')
@Controller('reports')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class ReportController {
  constructor(private readonly reportService: ReportService) { }

  private formatResponse(result: any) {
    const { data, totalCount, ...rest } = result;
    return {
      ...rest,
      docs: data,
      totalDocs: totalCount,
    };
  }

  @Get('users')
  @CheckPolicies(ReadReportPolicy)
  @ApiOperation({ summary: 'Get user report' })
  @ApiResponse({ status: HttpStatus.OK, type: UserReportResponseDto })
  async getUserReport(@Query() filterDto: UserReportFilterDto): Promise<any> {
    const result = await this.reportService.getUserReport(filterDto);
    return this.formatResponse(result);
  }

  @Get('campaigns')
  @CheckPolicies(ReadReportPolicy)
  @ApiOperation({ summary: 'Get campaign performance report' })
  @ApiResponse({ status: HttpStatus.OK, type: CampaignReportResponseDto })
  async getCampaignReport(@Query() filterDto: CampaignReportFilterDto): Promise<any> {
    const result = await this.reportService.getCampaignReport(filterDto);
    return this.formatResponse(result);
  }

  @Get('sms')
  @CheckPolicies(ReadReportPolicy)
  @ApiOperation({ summary: 'Get SMS delivery report' })
  @ApiResponse({ status: HttpStatus.OK, type: SmsReportResponseDto })
  async getSmsReport(@Query() filterDto: SmsReportFilterDto): Promise<any> {
    const result = await this.reportService.getSmsReport(filterDto);
    return this.formatResponse(result);
  }

  @Get('sms/export')
  @CheckPolicies(ReadReportPolicy)
  @ApiOperation({ summary: 'Download all matching SMS transmission logs as Excel' })
  async exportSms(@Query() filters: SmsReportFilterDto) {
    const result = await this.reportService.getSmsReport(filters, true);
    return excelFile('SMS_Transmission_Logs', 'SMS Transmission Logs', [
      'Recipient Phone', 'Recipient Name', 'Message Content', 'Campaign', 'Status', 'Provider ID',
      'Sent At (EAT)', 'Delivered At (EAT)', 'Failure Reason',
    ], result.data.map((row: any) => [
      row.recipient?.phoneNumber || row.phoneNumber || '', row.recipient?.name || '',
      row.smsMessage?.content || '', row.smsMessage?.campaign?.name || '', row.deliveryStatus || '',
      row.gatewayMessageId || '', formatExportDate(row.sentAt), formatExportDate(row.deliveredAt), row.failureReason || '',
    ]));
  }

  @Get('feedback/export')
  @CheckPolicies(ReadReportPolicy)
  @ApiOperation({ summary: 'Download all matching user sentiment records as Excel' })
  async exportFeedback(@Query() filters: FeedbackReportFilterDto) {
    const result = await this.reportService.getFeedbackReport(filters, true);
    const riskLabels = { high: 'High Risk', flagged: 'Medium Risk', normal: 'Normal' };
    return excelFile('User_Sentiment', 'User Sentiment', [
      'Phone', 'Recipient Name', 'Campaign', 'Response', 'Risk Level', 'Received At (EAT)',
    ], result.data.map((row: any) => [
      row.phoneNumber || row.recipient?.phoneNumber || '', row.recipient?.name || '', row.campaign?.name || '',
      row.responseText || '', riskLabels[row.riskLevel] || row.riskLevel || '', formatExportDate(row.receivedAt),
    ]));
  }

  @Get('feedback')
  @CheckPolicies(ReadReportPolicy)
  @ApiOperation({ summary: 'Get user feedback and risk report' })
  @ApiResponse({ status: HttpStatus.OK, type: FeedbackReportResponseDto })
  async getFeedbackReport(@Query() filterDto: FeedbackReportFilterDto): Promise<any> {
    const result = await this.reportService.getFeedbackReport(filterDto);
    return this.formatResponse(result);
  }

  @Get('recipients')
  @CheckPolicies(ReadReportPolicy)
  @ApiOperation({ summary: 'Get recipient demographics report' })
  @ApiResponse({ status: HttpStatus.OK, type: RecipientReportResponseDto })
  async getRecipientReport(@Query() filterDto: RecipientReportFilterDto): Promise<any> {
    const result = await this.reportService.getRecipientReport(filterDto);
    return this.formatResponse(result);
  }
}
