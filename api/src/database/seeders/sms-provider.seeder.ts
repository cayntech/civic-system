import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SmsProvider } from '../../sms/schemas/sms-provider.schema';

@Injectable()
export class SmsProviderSeeder {
  constructor(
    @InjectModel(SmsProvider.name)
    private readonly smsProviderModel: Model<SmsProvider>,
  ) {}

  async seed() {
    const smsProviders = [
      {
        name: 'Hormuud',
        slug: 'hormuud',
        status: 'active',
        parameters: {
          username: '',
          password: '',
        },
      },
      {
        name: 'Somtel',
        slug: 'somtel',
        status: 'active',
        parameters: {
          username: '',
          password: '',
        },
      },
    ];

    try {
      let addedCount = 0;
      let skippedCount = 0;

      for (const smsProvider of smsProviders) {
        // Check if SMS provider with this slug already exists
        const existing = await this.smsProviderModel.findOne({
          slug: smsProvider.slug,
        });

        if (existing) {
          skippedCount++;
        } else {
          // Create the new SMS provider
          await this.smsProviderModel.create(smsProvider);
          addedCount++;
        }
      }

      if (addedCount > 0) {
        console.log(
          `SMS providers seeding completed: ${addedCount} added, ${skippedCount} skipped`,
        );
      } else {
        console.log(`All SMS providers already exist: ${skippedCount} skipped`);
      }
    } catch (error) {
      console.error('Error seeding SMS providers:', error);
      throw error;
    }
  }

  async addNewSmsProvider(smsProvider: Partial<SmsProvider>) {
    try {
      const existing = await this.smsProviderModel.findOne({
        slug: smsProvider.slug,
      });
      if (!existing) {
        await this.smsProviderModel.create(smsProvider);
        console.log(
          `New SMS provider "${smsProvider.name}" added successfully`,
        );
        return true;
      } else {
        console.log(
          `SMS provider with slug "${smsProvider.slug}" already exists`,
        );
        return false;
      }
    } catch (error) {
      console.error('Error adding new SMS provider:', error);
      throw error;
    }
  }
}
