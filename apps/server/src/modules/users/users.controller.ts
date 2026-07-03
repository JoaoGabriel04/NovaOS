import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { IsIn, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

class CreateUserDto {
  @IsString()
  @Matches(/^[a-zA-Z0-9_.-]{3,32}$/, { message: 'Username: 3-32 chars, letters/numbers/._-' })
  username!: string;

  @IsString() @MinLength(1) displayName!: string;
  @IsString() @MinLength(4) password!: string;
  @IsOptional() @IsString() @Matches(/^\d{4,8}$/) pin?: string;
  @IsOptional() @IsIn(['light', 'dark']) theme?: 'light' | 'dark';
  @IsOptional() @IsString() accentColor?: string;
}

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** Lock screen needs the user list before any auth exists. */
  @Get()
  list() {
    return this.users.listPublic();
  }

  /** OOBE: local account creation. */
  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  get(@Param('id') id: string) {
    return this.users.getPublic(id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/preferences')
  updatePreferences(@Param('id') id: string, @Body() prefs: Record<string, unknown>) {
    return this.users.updatePreferences(id, prefs);
  }
}
