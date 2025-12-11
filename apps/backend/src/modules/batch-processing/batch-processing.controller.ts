import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/user.entity';
import { BatchProcessingService } from './batch-processing.service';
import { CreateBatchDto } from './dto/create-batch.dto';

@ApiTags('batches')
@Controller('batches')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BatchProcessingController {
  constructor(private batchProcessingService: BatchProcessingService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new batch' })
  async createBatch(@CurrentUser() user: User, @Body() createBatchDto: CreateBatchDto) {
    return this.batchProcessingService.createBatch(user.id, createBatchDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all user batches' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getBatches(
    @CurrentUser() user: User,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.batchProcessingService.findUserBatches(user.id, page, limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get batch by ID' })
  async getBatch(@Param('id') id: string, @CurrentUser() user: User) {
    return this.batchProcessingService.findById(id, user.id);
  }

  @Get(':id/progress')
  @ApiOperation({ summary: 'Get batch processing progress' })
  async getBatchProgress(@Param('id') id: string, @CurrentUser() user: User) {
    return this.batchProcessingService.getBatchProgress(id, user.id);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel batch processing' })
  async cancelBatch(@Param('id') id: string, @CurrentUser() user: User) {
    return this.batchProcessingService.cancelBatch(id, user.id);
  }

  @Post(':id/retry')
  @ApiOperation({ summary: 'Retry failed images in batch' })
  async retryBatch(@Param('id') id: string, @CurrentUser() user: User) {
    return this.batchProcessingService.retryBatch(id, user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete batch' })
  async deleteBatch(@Param('id') id: string, @CurrentUser() user: User) {
    return this.batchProcessingService.deleteBatch(id, user.id);
  }
}
