import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Counter, CounterDocument } from './schemas/counter.schema';

@Injectable()
export class CounterService {
  constructor(
    @InjectModel(Counter.name) private counterModel: Model<CounterDocument>,
  ) {}

  async getNextSequence(counterName: string, session?: any): Promise<string> {
    const currentYear = new Date().getFullYear();

    const options: any = {
      // In Mongoose v7, prefer returnDocument over new
      returnDocument: 'after',
      new: true, // kept for compatibility across versions
      upsert: true,
      setDefaultsOnInsert: true,
      rawResult: false,
    };

    if (session) {
      options.session = session;
    }

    const counter = (await this.counterModel
      .findOneAndUpdate(
        { name: counterName, year: currentYear },
        { $inc: { sequence: 1 } },
        options,
      )
      .exec()) as unknown as CounterDocument | null;

    if (!counter) {
      throw new Error(`Failed to generate sequence for ${counterName}`);
    }

    const sequence = counter.sequence.toString().padStart(6, '0');

    switch (counterName) {
      case 'order':
        return `ORD-${currentYear}-${sequence}`;
      case 'payment':
        return `PAY-${currentYear}-${sequence}`;
      default:
        return `${counterName.toUpperCase()}-${currentYear}-${sequence}`;
    }
  }

  async resetYearlyCounters(): Promise<void> {
    const currentYear = new Date().getFullYear();
    const counterNames = ['order', 'payment'];

    for (const name of counterNames) {
      await this.counterModel.findOneAndUpdate(
        { name, year: currentYear },
        { sequence: 0 },
        { upsert: true, setDefaultsOnInsert: true },
      );
    }
  }
}
