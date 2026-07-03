import { Body, Controller, Post } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';
import { AuthService } from './auth.service';

class PasswordLoginDto {
  @IsString() username!: string;
  @IsString() @MinLength(1) password!: string;
}

class PinLoginDto {
  @IsString() username!: string;
  @IsString() @MinLength(4) pin!: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  login(@Body() dto: PasswordLoginDto) {
    return this.auth.loginWithPassword(dto.username, dto.password);
  }

  @Post('login/pin')
  loginPin(@Body() dto: PinLoginDto) {
    return this.auth.loginWithPin(dto.username, dto.pin);
  }
}
