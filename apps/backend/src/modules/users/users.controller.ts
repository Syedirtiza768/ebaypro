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
import { RolesGuard } from '../roles/roles.guard';
import { Roles } from '../roles/roles.decorator';
import { AuditLog } from '../audit/audit.interceptor';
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
  @Roles('tenant_admin', 'super_admin')
  @AuditLog({ action: 'CREATE', resourceType: 'USER', description: 'Created new user' })
  @ApiOperation({ summary: 'Create new user (Tenant Admin)' })
  @ApiResponse({ status: 201, type: UserResponseDto })
  async createUser(@Body() createUserDto: CreateUserDto): Promise<UserResponseDto> {
    return this.usersService.createUserDirectly(createUserDto);
  }

  @Get()
  @Roles('tenant_admin', 'manager', 'super_admin')
  @ApiOperation({ summary: 'Get all users in current tenant' })
  @ApiResponse({ status: 200, type: [UserResponseDto] })
  async getAllUsers(): Promise<UserResponseDto[]> {
    return this.usersService.findAllInTenant();
  }

  @Get(':id')
  @Roles('tenant_admin', 'manager', 'super_admin')
  @ApiOperation({ summary: 'Get user by ID in current tenant' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async getUser(@Param('id') id: string): Promise<UserResponseDto> {
    return this.usersService.findByIdInTenant(id);
  }

  @Patch(':id')
  @Roles('tenant_admin', 'super_admin')
  @AuditLog({ action: 'UPDATE', resourceType: 'USER', description: 'Updated user' })
  @ApiOperation({ summary: 'Update user (Tenant Admin)' })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async updateUser(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    return this.usersService.updateUserInTenant(id, updateUserDto);
  }

  @Delete(':id')
  @Roles('tenant_admin', 'super_admin')
  @AuditLog({ action: 'DELETE', resourceType: 'USER', description: 'Deleted user' })
  @ApiOperation({ summary: 'Delete user (Tenant Admin)' })
  @ApiResponse({ status: 204 })
  async deleteUser(@Param('id') id: string): Promise<void> {
    return this.usersService.deleteUserFromTenant(id);
  }

  @Post(':id/reset-password')
  @Roles('tenant_admin', 'super_admin')
  @AuditLog({
    action: 'UPDATE',
    resourceType: 'USER',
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
