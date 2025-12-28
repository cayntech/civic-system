import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';

@Injectable()
export class ConnectionManagerService implements OnModuleInit, OnModuleDestroy {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  /**
   * Initialize module and check connection status
   */
  async onModuleInit(): Promise<void> {
    // Wait a bit for connection to establish
    setTimeout(() => {
      const status = this.getConnectionStatus();
      const dbName = this.getDatabaseName();

      console.log(`🔍 Database connection status: ${status}`);
      console.log(`📊 Database name: ${dbName}`);

      if (this.isConnected()) {
        console.log('✅ Database is ready and connected');
      } else {
        console.log('❌ Database connection failed or not ready');
      }
    }, 1000);
  }

  /**
   * Get the current database connection
   */
  getConnection(): Connection {
    return this.connection;
  }

  /**
   * Check if the database is connected
   */
  isConnected(): boolean {
    return this.connection.readyState === 1;
  }

  /**
   * Get connection status
   */
  getConnectionStatus(): string {
    const states = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };
    return states[this.connection.readyState] || 'unknown';
  }

  /**
   * Get database name
   */
  getDatabaseName(): string {
    return this.connection.db?.databaseName || 'unknown';
  }

  /**
   * Close the database connection
   */
  async closeConnection(): Promise<void> {
    if (this.connection.readyState !== 0) {
      await this.connection.close();
      console.log('🔌 Database connection closed');
    }
  }

  /**
   * Cleanup on module destroy
   */
  async onModuleDestroy(): Promise<void> {
    await this.closeConnection();
  }
}
