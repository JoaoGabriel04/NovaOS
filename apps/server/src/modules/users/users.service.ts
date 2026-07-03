import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as argon2 from 'argon2';
import type { PublicUser } from '@novaos/types';
import { PrismaService } from '../../prisma/prisma.service';
import { KNOWN_FOLDERS } from '@novaos/types';

interface CreateUserInput {
  username: string;
  displayName: string;
  password: string;
  pin?: string;
  theme?: 'light' | 'dark';
  accentColor?: string;
  securityQuestions?: Array<{ question: string; answer: string }>;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Includes password/pin hashes — internal use by AuthService only. */
  findByUsernameWithSecrets(username: string) {
    return this.prisma.user.findUnique({ where: { username } });
  }

  /** Lock/login screen listing — never exposes hashes. */
  async listPublic(): Promise<PublicUser[]> {
    const users = await this.prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
    return users.map((u) => this.toPublic(u));
  }

  async getPublic(id: string): Promise<PublicUser> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return this.toPublic(user);
  }

  /**
   * OOBE account creation. Creating the user, hashing credentials,
   * seeding known folders and marking OOBE complete happens in ONE
   * transaction — a crash mid-boot never leaves a half-created profile.
   */
  async create(input: CreateUserInput): Promise<PublicUser> {
    const exists = await this.prisma.user.findUnique({ where: { username: input.username } });
    if (exists) throw new ConflictException('Username already taken');

    const passwordHash = await argon2.hash(input.password);
    const pinHash = input.pin ? await argon2.hash(input.pin) : null;
    const questionHashes = await Promise.all(
      (input.securityQuestions ?? []).map(async (q, i) => ({
        question: q.question,
        answerHash: await argon2.hash(q.answer.trim().toLowerCase()),
        position: i,
      })),
    );

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          username: input.username,
          displayName: input.displayName,
          passwordHash,
          pinHash,
          theme: input.theme ?? 'dark',
          accentColor: input.accentColor ?? '#4CC2FF',
          securityQuestions: { create: questionHashes },
        },
      });

      for (const name of KNOWN_FOLDERS) {
        await tx.fsNode.create({
          data: { ownerId: created.id, name, type: 'FOLDER', parentId: null },
        });
      }

      await tx.systemState.upsert({
        where: { key: 'oobe.completed' },
        update: { value: 'true' },
        create: { key: 'oobe.completed', value: 'true' },
      });

      return created;
    });

    return this.toPublic(user);
  }

  async updatePreferences(id: string, prefs: Partial<Record<string, unknown>>) {
    const allowed = [
      'theme',
      'accentColor',
      'wallpaperId',
      'wallpaperFit',
      'reducedMotion',
      'nightLight',
      'taskbarAlignment',
      'displayName',
      'avatarUrl',
    ] as const;
    const data = Object.fromEntries(
      Object.entries(prefs).filter(([k]) => (allowed as readonly string[]).includes(k)),
    );
    const user = await this.prisma.user.update({ where: { id }, data });
    return this.toPublic(user);
  }

  private toPublic(u: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
    pinHash: string | null;
    theme: string;
    accentColor: string;
    wallpaperId: string | null;
    wallpaperFit: string;
    reducedMotion: boolean;
    nightLight: boolean;
    taskbarAlignment: string;
    createdAt: Date;
  }): PublicUser {
    return {
      id: u.id,
      username: u.username,
      displayName: u.displayName,
      avatarUrl: u.avatarUrl,
      hasPin: Boolean(u.pinHash),
      preferences: {
        theme: u.theme as 'light' | 'dark',
        accentColor: u.accentColor,
        wallpaperId: u.wallpaperId,
        wallpaperFit: u.wallpaperFit as PublicUser['preferences']['wallpaperFit'],
        reducedMotion: u.reducedMotion,
        nightLight: u.nightLight,
        taskbarAlignment: u.taskbarAlignment as 'center' | 'left',
      },
      createdAt: u.createdAt.toISOString(),
    };
  }
}
