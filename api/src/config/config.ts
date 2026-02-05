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
});
