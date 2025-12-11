import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private s3Client: S3Client;
  private bucketName: string;

  constructor(private configService: ConfigService) {
    this.bucketName = this.configService.get('S3_BUCKET_NAME');

    this.s3Client = new S3Client({
      endpoint: this.configService.get('S3_ENDPOINT'),
      region: this.configService.get('S3_REGION'),
      credentials: {
        accessKeyId: this.configService.get('S3_ACCESS_KEY_ID'),
        secretAccessKey: this.configService.get('S3_SECRET_ACCESS_KEY'),
      },
      forcePathStyle: true,
      tls: this.configService.get('S3_USE_SSL') === 'true',
    });
  }

  async uploadImage(
    file: Express.Multer.File,
    folder: string = 'images',
  ): Promise<{ key: string; url: string }> {
    const fileName = `${folder}/${uuidv4()}-${file.originalname}`;

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: fileName,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    await this.s3Client.send(command);

    const url = await this.getSignedUrl(fileName);

    this.logger.log(`Uploaded image: ${fileName}`);

    return {
      key: fileName,
      url,
    };
  }

  async uploadOptimizedImage(
    file: Express.Multer.File,
    folder: string = 'images',
  ): Promise<{ key: string; url: string; width: number; height: number }> {
    // Optimize image
    const optimizedBuffer = await sharp(file.buffer)
      .resize(1600, 1600, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .jpeg({ quality: 85 })
      .toBuffer();

    const metadata = await sharp(optimizedBuffer).metadata();

    const fileName = `${folder}/${uuidv4()}.jpg`;

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: fileName,
      Body: optimizedBuffer,
      ContentType: 'image/jpeg',
    });

    await this.s3Client.send(command);

    const url = await this.getSignedUrl(fileName);

    this.logger.log(`Uploaded optimized image: ${fileName}`);

    return {
      key: fileName,
      url,
      width: metadata.width,
      height: metadata.height,
    };
  }

  async createThumbnail(
    file: Express.Multer.File,
    folder: string = 'thumbnails',
  ): Promise<{ key: string; url: string }> {
    const thumbnailBuffer = await sharp(file.buffer)
      .resize(300, 300, {
        fit: 'cover',
      })
      .jpeg({ quality: 80 })
      .toBuffer();

    const fileName = `${folder}/${uuidv4()}-thumb.jpg`;

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: fileName,
      Body: thumbnailBuffer,
      ContentType: 'image/jpeg',
    });

    await this.s3Client.send(command);

    const url = await this.getSignedUrl(fileName);

    return {
      key: fileName,
      url,
    };
  }

  async getSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });

    return getSignedUrl(this.s3Client, command, { expiresIn });
  }

  async uploadBuffer(
    buffer: Buffer,
    fileName: string,
    contentType: string,
  ): Promise<{ key: string; url: string }> {
    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: fileName,
      Body: buffer,
      ContentType: contentType,
    });

    await this.s3Client.send(command);

    const url = await this.getSignedUrl(fileName);

    return {
      key: fileName,
      url,
    };
  }
}
