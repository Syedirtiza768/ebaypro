import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Tenant, TenantStatus } from './tenant.entity';
import { CreateTenantDto, UpdateTenantDto } from './dto/tenant.dto';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Tenant)
    private tenantsRepository: Repository<Tenant>,
  ) {}

  async create(createTenantDto: CreateTenantDto): Promise<Tenant> {
    // Generate slug from name if not provided
    const slug = createTenantDto.slug || this.generateSlug(createTenantDto.name);

    // Check if slug already exists
    const existing = await this.tenantsRepository.findOne({
      where: { slug },
    });

    if (existing) {
      throw new ConflictException('Tenant with this slug already exists');
    }

    const tenant = this.tenantsRepository.create({
      ...createTenantDto,
      slug,
    });

    return await this.tenantsRepository.save(tenant);
  }

  async findAll(page = 1, limit = 20, search?: string, status?: TenantStatus) {
    const where: any = {};

    if (search) {
      where.name = ILike(`%${search}%`);
    }

    if (status) {
      where.status = status;
    }

    const [tenants, total] = await this.tenantsRepository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
      relations: ['users'],
    });

    return {
      tenants,
      total,
      page,
      pages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<Tenant> {
    const tenant = await this.tenantsRepository.findOne({
      where: { id },
      relations: ['users', 'stores'],
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return tenant;
  }

  async findBySlug(slug: string): Promise<Tenant> {
    const tenant = await this.tenantsRepository.findOne({
      where: { slug },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return tenant;
  }

  async update(id: string, updateTenantDto: UpdateTenantDto): Promise<Tenant> {
    const tenant = await this.findOne(id);

    // If slug is being updated, check for conflicts
    if (updateTenantDto.slug && updateTenantDto.slug !== tenant.slug) {
      const existing = await this.tenantsRepository.findOne({
        where: { slug: updateTenantDto.slug },
      });

      if (existing) {
        throw new ConflictException('Tenant with this slug already exists');
      }
    }

    Object.assign(tenant, updateTenantDto);
    return await this.tenantsRepository.save(tenant);
  }

  async suspend(id: string, reason: string): Promise<Tenant> {
    const tenant = await this.findOne(id);

    tenant.status = TenantStatus.SUSPENDED;
    tenant.suspendedAt = new Date();
    tenant.suspensionReason = reason;
    tenant.isActive = false;

    return await this.tenantsRepository.save(tenant);
  }

  async activate(id: string): Promise<Tenant> {
    const tenant = await this.findOne(id);

    tenant.status = TenantStatus.ACTIVE;
    tenant.suspendedAt = null;
    tenant.suspensionReason = null;
    tenant.isActive = true;

    return await this.tenantsRepository.save(tenant);
  }

  async remove(id: string): Promise<void> {
    const tenant = await this.findOne(id);
    await this.tenantsRepository.remove(tenant);
  }

  async getTenantStats(id: string) {
    const tenant = await this.tenantsRepository.findOne({
      where: { id },
      relations: ['users', 'stores'],
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return {
      id: tenant.id,
      name: tenant.name,
      status: tenant.status,
      userCount: tenant.users?.length || 0,
      storeCount: tenant.stores?.length || 0,
      createdAt: tenant.createdAt,
      trialEndsAt: tenant.trialEndsAt,
    };
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
