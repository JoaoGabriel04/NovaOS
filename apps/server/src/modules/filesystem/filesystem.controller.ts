import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { IsOptional, IsString, MinLength } from 'class-validator';
import { FilesystemService } from './filesystem.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

class CreateFolderDto {
  @IsOptional() @IsString() parentId?: string;
  @IsString() @MinLength(1) name!: string;
}

class RenameDto {
  @IsString() @MinLength(1) name!: string;
}

class MoveDto {
  @IsOptional() @IsString() parentId?: string;
}

interface AuthedRequest {
  user: { userId: string };
}

@UseGuards(JwtAuthGuard)
@Controller('fs')
export class FilesystemController {
  constructor(private readonly fs: FilesystemService) {}

  @Get('children')
  children(@Req() req: AuthedRequest, @Query('parentId') parentId?: string) {
    return this.fs.listChildren(req.user.userId, parentId ?? null);
  }

  @Post('folders')
  createFolder(@Req() req: AuthedRequest, @Body() dto: CreateFolderDto) {
    return this.fs.createFolder(req.user.userId, dto.parentId ?? null, dto.name);
  }

  @Patch(':id/rename')
  rename(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: RenameDto) {
    return this.fs.rename(req.user.userId, id, dto.name);
  }

  @Patch(':id/trash')
  trash(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.fs.trash(req.user.userId, id);
  }

  @Patch(':id/restore')
  restore(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.fs.restore(req.user.userId, id);
  }

  @Patch(':id/move')
  move(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: MoveDto) {
    return this.fs.move(req.user.userId, id, dto.parentId ?? null);
  }
}
