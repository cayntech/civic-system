export default () => ({
  port: parseInt(process.env.PORT ?? '5000', 10),
  jwtSecret: process.env.JWT_SECRET ?? 'secret',
  jwtExpirationTime: process.env.JWT_EXPIRATION_TIME ?? '3600s',
  databaseUrl: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017',
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3000',
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  // Redis configuration
  redis: {
    host: process.env.REDIS_HOST ?? '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB ?? '0', 10),
    ttl: parseInt(process.env.REDIS_TTL ?? '3600', 10),
  },
  // Hormuud SMS credentials
  HORMUUD_USERNAME: process.env.HORMUUD_USERNAME,
  HORMUUD_PASSWORD: process.env.HORMUUD_PASSWORD,
  bunny: {
    apiKey: process.env.BUNNY_STORAGE_ACCESS_KEY,
    streamApiKey: process.env.BUNNY_STREAM_ACCESS_KEY,
    storageZone: process.env.BUNNY_STORAGE_ZONE,
    region: process.env.BUNNY_REGION || 'sg',
    cdnUrl: process.env.BUNNY_STORAGE_PUBLIC_URL,
    folder: process.env.BUNNY_FOLDER_NAME || 'SOMRevision',
    libraryId: process.env.BUNNY_LIBRARY_ID,
    storageBaseUrl:
      process.env.BUNNY_STORAGE_BASE_URL || 'https://storage.bunnycdn.com',
    streamBaseUrl:
      process.env.BUNNY_STREAM_BASE_URL || 'https://video.bunnycdn.com/library',
  },
});
