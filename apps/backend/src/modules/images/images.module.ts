import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { ImagesController } from './images.controller';
import { ImagesService } from './images.service';
import { Image } from './image.entity';
import { Batch } from '../batch-processing/batch.entity';
import { StorageModule } from '../storage/storage.module';
import { QueueClientModule } from '../queue/queue-client.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Image, Batch]),
    MulterModule.register({
      limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760, // 10MB
      },
    }),
    StorageModule,
    QueueClientModule,
  ],
  controllers: [ImagesController],
  providers: [ImagesService],
  exports: [ImagesService],
})
export class ImagesModule {}
