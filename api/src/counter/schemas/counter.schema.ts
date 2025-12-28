import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type CounterDocument = Counter & Document;

@Schema({
  timestamps: true,
  versionKey: false,
})
export class Counter {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, default: 0 })
  sequence: number;

  @Prop({ required: true })
  year: number;
}

export const CounterSchema = SchemaFactory.createForClass(Counter);

// Compound unique index for efficient queries and year reset
CounterSchema.index({ name: 1, year: 1 }, { unique: true });
