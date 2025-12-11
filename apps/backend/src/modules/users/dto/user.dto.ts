import { IsEmail, IsString, MinLength, IsOptional, IsBoolean, IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'SecurePassword123!', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ example: 'John' })
  @IsString()
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @IsString()
  lastName: string;

  @ApiProperty({ example: ['manager'], description: 'Array of role names to assign', required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  roleNames?: string[];

  @ApiProperty({ example: true, description: 'Force user to reset password on first login', required: false })
  @IsBoolean()
  @IsOptional()
  forcePasswordReset?: boolean;
}

export class UpdateUserDto {
  @ApiProperty({ example: 'John', required: false })
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiProperty({ example: 'Doe', required: false })
  @IsString()
  @IsOptional()
  lastName?: string;

  @ApiProperty({ example: ['manager', 'staff'], required: false })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  roleNames?: string[];

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class ResetPasswordDto {
  @ApiProperty({ example: 'NewSecurePassword123!' })
  @IsString()
  @MinLength(8)
  newPassword: string;

  @ApiProperty({ example: true, description: 'Force user to change password on next login', required: false })
  @IsBoolean()
  @IsOptional()
  forcePasswordReset?: boolean;
}

export class UserResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  forcePasswordReset: boolean;

  @ApiProperty()
  lastLoginAt: Date | null;

  @ApiProperty()
  roles: Array<{
    id: string;
    name: string;
    permissions: string[];
  }>;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
