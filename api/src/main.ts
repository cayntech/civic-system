import * as dns from 'dns';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

// Some Windows/dev setups point Node DNS at 127.0.0.1 with no resolver running,
// which breaks mongodb+srv SRV lookups (Compass and production use system DNS).
const dnsServers = dns.getServers();
if (
  dnsServers.length === 0 ||
  dnsServers.every((server) => server.startsWith('127.'))
) {
  dns.setServers([...dnsServers, '8.8.8.8', '1.1.1.1']);
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Global prefix
  app.setGlobalPrefix('api/v1');

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Enable CORS
  app.enableCors();

  app.useGlobalFilters(new GlobalExceptionFilter());

  const port =
    configService.get<number>('PORT') ||
    configService.get<number>('port') ||
    5000;
  await app.listen(port);
}
bootstrap();
