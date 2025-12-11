import { NestFactory } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { WorkersModule } from './modules/queue/workers/workers.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get('REDIS_HOST'),
          port: configService.get('REDIS_PORT'),
          password: configService.get('REDIS_PASSWORD') || undefined,
        },
      }),
    }),
    WorkersModule,
  ],
})
class WorkersAppModule {}

async function bootstrap() {
  try {
    const app = await NestFactory.create(WorkersAppModule, {
      logger: ['log', 'error', 'warn'],
    });
    const config = app.get(ConfigService);
    const redisHost = config.get('REDIS_HOST');
    const redisPort = config.get('REDIS_PORT');
    console.log(`🚀 Workers running with Redis at ${redisHost}:${redisPort}`);
  } catch (error) {
    console.error('Failed to start workers:', error);
    process.exit(1);
  }
}

bootstrap();
