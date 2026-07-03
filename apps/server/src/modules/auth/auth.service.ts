import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { UsersService } from '../users/users.service';

export interface JwtPayload {
  sub: string;
  username: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async loginWithPassword(username: string, password: string) {
    const user = await this.users.findByUsernameWithSecrets(username);
    if (!user || !(await argon2.verify(user.passwordHash, password))) {
      throw new UnauthorizedException('Incorrect username or password');
    }
    return this.issue(user.id, user.username);
  }

  async loginWithPin(username: string, pin: string) {
    const user = await this.users.findByUsernameWithSecrets(username);
    if (!user?.pinHash || !(await argon2.verify(user.pinHash, pin))) {
      throw new UnauthorizedException('Incorrect PIN');
    }
    return this.issue(user.id, user.username);
  }

  private issue(sub: string, username: string) {
    const payload: JwtPayload = { sub, username };
    return { accessToken: this.jwt.sign(payload) };
  }
}
