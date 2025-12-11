import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../roles/guards/roles.guard';
import { Roles } from '../roles/decorators/roles.decorator';
import { AuditLog } from '../audit/audit.interceptor';
import { AuditAction, AuditResourceType } from '../audit/audit-log.entity';
import { SystemRole } from '../roles/role.entity';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from './user.entity';
import { UsersService } from './users.service';
import {
  CreateUserDto,
  UpdateUserDto,
  ResetPasswordDto,
  UserResponseDto,
} from './dto/user.dto';

@ApiTags('users')
@Controller('tenant/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@CurrentUser() user: User) {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      hasEbayCredentials: !!user.ebayCredentials?.appId,
    };
  }

  @Post()
  @Roles(SystemRole.TENANT_ADMIN, SystemRole.SUPER_ADMIN)
  @AuditLog({ action: AuditAction.CREATE, resourceType: AuditResourceType.USER, description: 'Created new user' })
  @ApiOperation({ summary: 'Create new user (Tenant Admin)' })
  @ApiResponse({ status: 201, type: UserResponseDto })
  async createUser(@Body() createUserDto: CreateUserDto): Promise<UserResponseDto> {
    return this.usersService.createUserDirectly(createUserDto);
  }

  @Get()
  @Roles(SystemRole.TENANT_ADMIN, SystemRole.MANAGER, SystemRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get all users in current tenant' })
  @ApiResponse({ status: 200, type: [UserResponseDto] })
  async getAllUsers(): Promise<UserResponseDto[]> {
    return this.usersService.findAllInTenant();
  }

  @Get(':id')
  @Roles(SystemRole.TENANT_ADMIN, SystemRole.MANAGER, SystemRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Get user by ID in current tenant' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async getUser(@Param('id') id: string): Promise<UserResponseDto> {
    return this.usersService.findByIdInTenant(id);
  }

  @Patch(':id')
  @Roles(SystemRole.TENANT_ADMIN, SystemRole.SUPER_ADMIN)
  @AuditLog({ action: AuditAction.UPDATE, resourceType: AuditResourceType.USER, description: 'Updated user' })
  @ApiOperation({ summary: 'Update user (Tenant Admin)' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async updateUser(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    return this.usersService.updateUserInTenant(id, updateUserDto);
  }

  @Delete(':id')
  @Roles(SystemRole.TENANT_ADMIN, SystemRole.SUPER_ADMIN)
  @AuditLog({ action: AuditAction.DELETE, resourceType: AuditResourceType.USER, description: 'Deleted user' })
  @ApiOperation({ summary: 'Delete user (Tenant Admin)' })
  @ApiResponse({ status: 204 })
  async deleteUser(@Param('id') id: string): Promise<void> {
    return this.usersService.deleteUserFromTenant(id);
  }

  @Post(':id/reset-password')
  @Roles(SystemRole.TENANT_ADMIN, SystemRole.SUPER_ADMIN)
  @AuditLog({
    action: AuditAction.UPDATE,
    resourceType: AuditResourceType.USER,
    description: 'Reset user password',
  })
  @ApiOperation({ summary: 'Reset user password (Tenant Admin)' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async resetPassword(
    @Param('id') id: string,
    @Body() resetPasswordDto: ResetPasswordDto,
  ): Promise<UserResponseDto> {
    return this.usersService.resetUserPassword(id, resetPasswordDto);
  }
}
