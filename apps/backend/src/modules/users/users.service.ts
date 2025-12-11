import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import bcrypt from 'bcryptjs';
import { User } from './user.entity';
import { Role } from '../roles/role.entity';
import { TenantContext } from '../tenants/tenant-context.service';
import {
  CreateUserDto,
  UpdateUserDto,
  ResetPasswordDto,
  UserResponseDto,
} from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Role)
    private rolesRepository: Repository<Role>,
    private tenantContext: TenantContext,
  ) {}

  async findById(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email },
    });
  }

  async updateEbayCredentials(
    userId: string,
    credentials: {
      appId?: string;
      certId?: string;
      devId?: string;
      userToken?: string;
    },
  ): Promise<User> {
    const user = await this.findById(userId);
    user.ebayCredentials = {
      ...user.ebayCredentials,
      ...credentials,
    };
    return this.usersRepository.save(user);
  }

  /**
   * Create a new user directly within the current tenant (no email invitation)
   * Used by Tenant Admins to add users to their organization
   */
  async createUserDirectly(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const tenantId = this.tenantContext.getTenantId();

    if (!tenantId) {
      throw new BadRequestException('Tenant context is required');
    }

    // Check if user already exists
    const existingUser = await this.usersRepository.findOne({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

    // Get roles to assign
    let roles: Role[] = [];
    if (createUserDto.roleNames && createUserDto.roleNames.length > 0) {
      roles = await this.rolesRepository.find({
        where: { name: In(createUserDto.roleNames) },
      });

      if (roles.length !== createUserDto.roleNames.length) {
        throw new BadRequestException('One or more roles not found');
      }

      // Prevent assigning super_admin role
      const hasSuperAdmin = roles.some((r) => r.name === 'super_admin');
      if (hasSuperAdmin) {
        throw new BadRequestException('Cannot assign super_admin role to tenant users');
      }
    }

    // Create user
    const user = this.usersRepository.create({
      email: createUserDto.email,
      password: hashedPassword,
      firstName: createUserDto.firstName,
      lastName: createUserDto.lastName,
      tenantId,
      roles,
      forcePasswordReset: createUserDto.forcePasswordReset ?? false,
      isActive: true,
    });

    await this.usersRepository.save(user);

    // Load with relations for response
    const userWithRelations = await this.usersRepository.findOne({
      where: { id: user.id },
      relations: ['roles'],
    });

    return this.toUserResponse(userWithRelations);
  }

  /**
   * Find all users in the current tenant
   */
  async findAllInTenant(): Promise<UserResponseDto[]> {
    const tenantId = this.tenantContext.getTenantId();

    if (!tenantId) {
      throw new BadRequestException('Tenant context is required');
    }

    const users = await this.usersRepository.find({
      where: { tenantId },
      relations: ['roles'],
      order: { createdAt: 'DESC' },
    });

    return users.map((u) => this.toUserResponse(u));
  }

  /**
   * Find user by ID within current tenant
   */
  async findByIdInTenant(userId: string): Promise<UserResponseDto> {
    const tenantId = this.tenantContext.getTenantId();

    if (!tenantId) {
      throw new BadRequestException('Tenant context is required');
    }

    const user = await this.usersRepository.findOne({
      where: { id: userId, tenantId },
      relations: ['roles'],
    });

    if (!user) {
      throw new NotFoundException('User not found in this tenant');
    }

    return this.toUserResponse(user);
  }

  /**
   * Update user within current tenant
   */
  async updateUserInTenant(
    userId: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const tenantId = this.tenantContext.getTenantId();

    if (!tenantId) {
      throw new BadRequestException('Tenant context is required');
    }

    const user = await this.usersRepository.findOne({
      where: { id: userId, tenantId },
      relations: ['roles'],
    });

    if (!user) {
      throw new NotFoundException('User not found in this tenant');
    }

    // Update basic fields
    if (updateUserDto.firstName) user.firstName = updateUserDto.firstName;
    if (updateUserDto.lastName) user.lastName = updateUserDto.lastName;
    if (typeof updateUserDto.isActive === 'boolean')
      user.isActive = updateUserDto.isActive;

    // Update roles if provided
    if (updateUserDto.roleNames) {
      const roles = await this.rolesRepository.find({
        where: { name: In(updateUserDto.roleNames) },
      });

      if (roles.length !== updateUserDto.roleNames.length) {
        throw new BadRequestException('One or more roles not found');
      }

      // Prevent assigning super_admin role
      const hasSuperAdmin = roles.some((r) => r.name === 'super_admin');
      if (hasSuperAdmin) {
        throw new BadRequestException('Cannot assign super_admin role to tenant users');
      }

      user.roles = roles;
    }

    await this.usersRepository.save(user);

    // Reload with relations
    const updatedUser = await this.usersRepository.findOne({
      where: { id: userId },
      relations: ['roles'],
    });

    return this.toUserResponse(updatedUser);
  }

  /**
   * Delete user from current tenant
   */
  async deleteUserFromTenant(userId: string): Promise<void> {
    const tenantId = this.tenantContext.getTenantId();

    if (!tenantId) {
      throw new BadRequestException('Tenant context is required');
    }

    const user = await this.usersRepository.findOne({
      where: { id: userId, tenantId },
    });

    if (!user) {
      throw new NotFoundException('User not found in this tenant');
    }

    await this.usersRepository.remove(user);
  }

  /**
   * Reset user password (Tenant Admin or Super Admin action)
   */
  async resetUserPassword(
    userId: string,
    resetPasswordDto: ResetPasswordDto,
  ): Promise<UserResponseDto> {
    const tenantId = this.tenantContext.getTenantId();

    if (!tenantId) {
      throw new BadRequestException('Tenant context is required');
    }

    const user = await this.usersRepository.findOne({
      where: { id: userId, tenantId },
      relations: ['roles'],
    });

    if (!user) {
      throw new NotFoundException('User not found in this tenant');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(resetPasswordDto.newPassword, 10);

    user.password = hashedPassword;
    user.forcePasswordReset = resetPasswordDto.forcePasswordReset ?? true;

    await this.usersRepository.save(user);

    return this.toUserResponse(user);
  }

  /**
   * Convert User entity to UserResponseDto
   */
  private toUserResponse(user: User): UserResponseDto {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      isActive: user.isActive,
      forcePasswordReset: user.forcePasswordReset ?? false,
      lastLoginAt: user.lastLoginAt ?? null,
      roles: user.roles
        ? user.roles.map((r) => ({
            id: r.id,
            name: r.name,
            permissions: r.permissions,
          }))
        : [],
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
