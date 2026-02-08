import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel } from 'mongoose';
import {
  SmsProvider,
  SmsProviderDocument,
} from './schemas/sms-provider.schema';
import { BaseService } from '../common/services/base.service';
import { UpdateSmsProviderDto } from './dto/update-sms-provider.dto';
import {
  detectProviderFromPhoneNumber,
  isValidPhoneNumber,
  normalizePhoneNumber,
} from './utils/phone-number.util';
import {
  sendHormuudSmsBasic,
  sendHormuudSmsBearer,
  sendHormuudBulkSms,
  getHormuudDeliveryStatus,
  getHormuudDeliveryStatusGet,
} from './utils/hormuud-sms.util';
import { SmsProvider as SmsProviderEnum, PhoneFormat } from './enums';
import { SendSmsDto, HormuudApiType } from './dto/send-sms.dto';
import { SendBulkSmsDto } from './dto/send-bulk-sms.dto';

@Injectable()
export class SmsService extends BaseService<SmsProviderDocument> {
  constructor(
    @InjectModel(SmsProvider.name)
    private smsProviderModel: Model<SmsProviderDocument> &
      PaginateModel<SmsProviderDocument>,
  ) {
    super(smsProviderModel, SmsProvider.name);
  }

  async updateSmsProvider(
    id: string,
    updateSmsProviderDto: UpdateSmsProviderDto,
  ): Promise<SmsProviderDocument> {
    // Check if the update DTO contains restricted fields
    const restrictedFields = ['slug'];
    const providedFields = Object.keys(updateSmsProviderDto);
    const restrictedFieldsFound = providedFields.filter((field) =>
      restrictedFields.includes(field),
    );

    if (restrictedFieldsFound.length > 0) {
      throw new BadRequestException(
        `Cannot update restricted fields: ${restrictedFieldsFound.join(', ')}. Only status and parameters can be updated.`,
      );
    }

    // If parameters are being updated, merge them with existing parameters
    if (updateSmsProviderDto.parameters) {
      const existingSmsProvider = await this.smsProviderModel.findById(id);
      if (!existingSmsProvider) {
        throw new NotFoundException('SMS provider not found');
      }

      // Merge the new parameters with existing ones to preserve all required keys
      const mergedParameters = {
        ...existingSmsProvider.parameters,
        ...updateSmsProviderDto.parameters,
      };

      // Update the DTO with merged parameters
      updateSmsProviderDto.parameters = mergedParameters;
    }

    const smsProvider = await this.smsProviderModel.findByIdAndUpdate(
      id,
      updateSmsProviderDto,
      { new: true, runValidators: true },
    );

    if (!smsProvider) {
      throw new NotFoundException('SMS provider not found');
    }

    return smsProvider;
  }

  async getActiveSmsProviders(): Promise<SmsProviderDocument[]> {
    const smsProviders = await this.smsProviderModel
      .find({ status: 'active' })
      .sort({ name: 1 });

    return smsProviders;
  }

  async listSmsProviders(): Promise<SmsProviderDocument[]> {
    const smsProviders = await this.smsProviderModel.find().sort({ name: 1 });

    return smsProviders;
  }

  async findAll(queryParams: any, user?: any): Promise<any> {
    const result = await super.findAll(queryParams, user);
    return result;
  }

  //* send sms to a phone number
  async sendSms(
    sendSmsDto: SendSmsDto,
  ): Promise<{ success: boolean; message: string; messageId?: string; refId?: string }> {
    const { phoneNumber, message, refId, apiType } = sendSmsDto;

    // Validate phone number format
    if (!isValidPhoneNumber(phoneNumber)) {
      return {
        success: false,
        message: 'Invalid phone number format',
      };
    }

    // Detect provider from phone number
    const detectedProvider = detectProviderFromPhoneNumber(phoneNumber);
    if (!detectedProvider) {
      return {
        success: false,
        message: 'Unable to detect SMS provider for this phone number',
      };
    }

    if (detectedProvider === SmsProviderEnum.OTHER) {
      return {
        success: false,
        message: 'International SMS sending is not supported yet',
      };
    }

    // Group providers that use the same SMS gateway
    const isHormuudGateway =
      detectedProvider === SmsProviderEnum.HORMUUD ||
      detectedProvider === SmsProviderEnum.SOMNET ||
      detectedProvider === SmsProviderEnum.TELESOM ||
      detectedProvider === SmsProviderEnum.GOLIS;

    // find the appropriate SMS provider
    const smsProvider = await this.smsProviderModel.findOne({
      slug: isHormuudGateway ? SmsProviderEnum.HORMUUD : detectedProvider,
      status: 'active',
    });

    if (!smsProvider) {
      return {
        success: false,
        message: `SMS provider '${detectedProvider}' not found or inactive`,
      };
    }

    const formattedPhone = normalizePhoneNumber(
      phoneNumber,
      PhoneFormat.NATIONAL,
    );

    if (!formattedPhone) {
      return {
        success: false,
        message: 'Invalid phone number format',
      };
    }

    // Send SMS based on provider
    if (isHormuudGateway) {
      const credentials = {
        username: smsProvider.parameters.username,
        password: smsProvider.parameters.password,
      };

      const result =
        apiType === HormuudApiType.BEARER
          ? await sendHormuudSmsBearer(formattedPhone, message, credentials, refId)
          : await sendHormuudSmsBasic(formattedPhone, message, credentials, refId);

      return {
        success: result.success,
        message: result.message,
        messageId: result.messageId,
        refId: result.refId,
      };
    }

    // For other providers, return not implemented
    return {
      success: false,
      message: `SMS sending not implemented for ${smsProvider.name} provider`,
    };
  }

  //* send bulk sms
  async sendBulkSms(
    sendBulkSmsDto: SendBulkSmsDto,
  ): Promise<any> {
    const { phoneNumbers, message, apiType } = sendBulkSmsDto;

    // For Hormuud bulk sending
    const smsProvider = await this.smsProviderModel.findOne({
      slug: SmsProviderEnum.HORMUUD,
      status: 'active',
    });

    if (!smsProvider) {
      throw new NotFoundException('Hormuud SMS provider not found or inactive');
    }

    const credentials = {
      username: smsProvider.parameters.username,
      password: smsProvider.parameters.password,
    };

    // Prepare payload (matches the Outbound/SendBulkSMS expectation)
    const messages = phoneNumbers.map((phone) => ({
      refid: Date.now().toString(),
      mobile: normalizePhoneNumber(phone, PhoneFormat.NATIONAL),
      message: message,
      senderid: 'Hopeline',
      mType: -1,
      eType: -1,
      validity: 0,
      delivery: 0,
    }));

    // sendHormuudBulkSms handles splitting etc. internally
    return await sendHormuudBulkSms(messages, credentials);
  }

  //* get delivery status
  async getDeliveryStatus(messageId: string, type: 'post' | 'get' = 'post'): Promise<any> {
    const smsProvider = await this.smsProviderModel.findOne({
      slug: SmsProviderEnum.HORMUUD,
      status: 'active',
    });

    if (!smsProvider) {
      throw new NotFoundException('Hormuud SMS provider not found or inactive');
    }

    const credentials = {
      username: smsProvider.parameters.username,
      password: smsProvider.parameters.password,
    };

    if (type === 'get') {
      return await getHormuudDeliveryStatusGet(messageId, credentials);
    }
    return await getHormuudDeliveryStatus(messageId, credentials);
  }
}
