import { Injectable } from '@nestjs/common';
import {
  MongooseOptionsFactory,
  MongooseModuleOptions,
} from '@nestjs/mongoose';

@Injectable()
export class DatabaseConfigService implements MongooseOptionsFactory {
  createMongooseOptions(): MongooseModuleOptions {
    const dbUri =
      process.env.MONGODB_URI || 'mongodb://localhost:27017/SOMRevision';

    console.log('🔄 Attempting to connect to database...');
    console.log(`📍 Database URI: ${dbUri}`);

    return {
      uri: dbUri,
      onConnectionCreate: (connection) => {
        connection.on('connected', () => {
          console.log('✅ Database connected successfully');
          console.log(`📍 Connected to: ${dbUri}`);
        });

        connection.on('disconnected', () => {
          console.log('❌ Database disconnected');
        });

        connection.on('error', (error) => {
          console.error('❌ Database connection error:', error.message);
        });

        connection.on('reconnected', () => {
          console.log('🔄 Database reconnected');
        });

        // Immediate connection status check
        if (connection.readyState === 1) {
          console.log('✅ Database connected successfully');
          console.log(`📍 Connected to: ${dbUri}`);
        }

        return connection;
      },
    };
  }
}
