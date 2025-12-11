import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TenantsService } from './tenants.service';
import { CreateTenantDto, UpdateTenantDto, SuspendTenantDto } from './dto/tenant.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BypassTenantCheck } from './tenant-scope.interceptor';
import { TenantStatus } from './tenant.entity';

@ApiTags('super-admin/tenants')
@Controller('super-admin/tenants')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@BypassTenantCheck() // Super Admin can access all tenants
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new tenant (Super Admin only)' })
  async create(@Body() createTenantDto: CreateTenantDto) {
    return await this.tenantsService.create(createTenantDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all tenants with pagination and filtering' })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
    @Query('search') search?: string,
    @Query('status') status?: TenantStatus,
  ) {
    return await this.tenantsService.findAll(page, limit, search, status);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get tenant details' })
  async findOne(@Param('id') id: string) {
    return await this.tenantsService.findOne(id);
  }

  @Get(':id/stats')
  @ApiOperation({ summary: 'Get tenant statistics' })
  async getStats(@Param('id') id: string) {
    return await this.tenantsService.getTenantStats(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update tenant details' })
  async update(
    @Param('id') id: string,
    @Body() updateTenantDto: UpdateTenantDto,
  ) {
    return await this.tenantsService.update(id, updateTenantDto);
  }

  @Post(':id/suspend')
  @ApiOperation({ summary: 'Suspend a tenant' })
  async suspend(
    @Param('id') id: string,
    @Body() suspendDto: SuspendTenantDto,
  ) {
    return await this.tenantsService.suspend(id, suspendDto.reason);
  }

  @Post(':id/activate')
  @ApiOperation({ summary: 'Activate a suspended tenant' })
  async activate(@Param('id') id: string) {
    return await this.tenantsService.activate(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a tenant (permanent)' })
  async remove(@Param('id') id: string) {
    await this.tenantsService.remove(id);
    return { message: 'Tenant deleted successfully' };
  }
}
