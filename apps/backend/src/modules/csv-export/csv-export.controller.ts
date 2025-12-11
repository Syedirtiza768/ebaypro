import { Controller, Post, Body, UseGuards, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/user.entity';
import { CSVExportService } from './csv-export.service';
import { ExportListingsDto } from './dto/export.dto';

@ApiTags('csv-export')
@Controller('csv-export')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CSVExportController {
  constructor(private csvExportService: CSVExportService) {}

  @Post()
  @ApiOperation({ summary: 'Export listings to CSV' })
  async exportListings(@CurrentUser() user: User, @Body() exportDto: ExportListingsDto) {
    return this.csvExportService.generateCSVExport(exportDto.listingIds, user.id);
  }

  @Post('batch/:batchId')
  @ApiOperation({ summary: 'Export batch listings to CSV' })
  async exportBatch(@Param('batchId') batchId: string, @CurrentUser() user: User) {
    return this.csvExportService.generateBatchCSVExport(batchId, user.id);
  }
}
