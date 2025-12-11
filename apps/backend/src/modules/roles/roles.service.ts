import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role, SystemRole } from './role.entity';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private rolesRepository: Repository<Role>,
  ) {}

  async findAll(): Promise<Role[]> {
    return await this.rolesRepository.find({
      order: { createdAt: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Role> {
    const role = await this.rolesRepository.findOne({
      where: { id },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    return role;
  }

  async findByName(name: SystemRole): Promise<Role | null> {
    return await this.rolesRepository.findOne({
      where: { name },
    });
  }

  hasPermission(roles: Role[], permission: string): boolean {
    // Super Admin has all permissions
    if (roles.some(role => role.name === SystemRole.SUPER_ADMIN)) {
      return true;
    }

    // Check if any role has the specific permission or wildcard
    for (const role of roles) {
      if (role.permissions.includes('*')) {
        return true;
      }

      // Check for exact match
      if (role.permissions.includes(permission)) {
        return true;
      }

      // Check for wildcard match (e.g., 'listings:*' matches 'listings:create')
      const [resource] = permission.split(':');
      if (role.permissions.includes(`${resource}:*`)) {
        return true;
      }
    }

    return false;
  }

  isSuperAdmin(roles: Role[]): boolean {
    return roles.some(role => role.name === SystemRole.SUPER_ADMIN);
  }

  isTenantAdmin(roles: Role[]): boolean {
    return roles.some(
      role =>
        role.name === SystemRole.TENANT_ADMIN ||
        role.name === SystemRole.SUPER_ADMIN,
    );
  }
}
