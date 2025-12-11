import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  Body,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/user.entity';
import { ImagesService } from './images.service';

@ApiTags('images')
@Controller('images')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ImagesController {
  constructor(private imagesService: ImagesService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload images to a batch' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', parseInt(process.env.MAX_FILES_PER_BATCH) || 100))
  async uploadImages(
    @UploadedFiles() files: Express.Multer.File[],
    @Body('batchId') batchId: string,
    @CurrentUser() user: User,
  ) {
    return this.imagesService.uploadImages(files, batchId, user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get image by ID' })
  async getImage(@Param('id') id: string) {
    return this.imagesService.findById(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete image' })
  async deleteImage(@Param('id') id: string, @CurrentUser() user: User) {
    return this.imagesService.deleteImage(id, user.id);
  }
}
