import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Virtual File System service.
 * All operations are scoped by ownerId (from the JWT) — a user can never
 * touch another profile's tree. Full copy/paste, recycle-bin restore and
 * storage-usage endpoints land in the File System phase; the core tree
 * operations below are already final.
 */
@Injectable()
export class FilesystemService {
  constructor(private readonly prisma: PrismaService) {}

  listChildren(ownerId: string, parentId: string | null) {
    return this.prisma.fsNode.findMany({
      where: { ownerId, parentId, trashed: false },
      orderBy: [{ type: 'desc' }, { name: 'asc' }],
    });
  }

  async createFolder(ownerId: string, parentId: string | null, name: string) {
    await this.assertNameFree(ownerId, parentId, name);
    return this.prisma.fsNode.create({
      data: { ownerId, parentId, name, type: 'FOLDER' },
    });
  }

  async rename(ownerId: string, id: string, name: string) {
    const node = await this.owned(ownerId, id);
    await this.assertNameFree(ownerId, node.parentId, name, id);
    return this.prisma.fsNode.update({ where: { id }, data: { name } });
  }

  /** Soft delete → Recycle Bin. Remembers origin for Restore. */
  async trash(ownerId: string, id: string) {
    const node = await this.owned(ownerId, id);
    return this.prisma.fsNode.update({
      where: { id },
      data: { trashed: true, trashedAt: new Date(), trashedFromId: node.parentId, parentId: null },
    });
  }

  async restore(ownerId: string, id: string) {
    const node = await this.owned(ownerId, id);
    if (!node.trashed) throw new BadRequestException('Node is not in the Recycle Bin');
    return this.prisma.fsNode.update({
      where: { id },
      data: { trashed: false, trashedAt: null, parentId: node.trashedFromId, trashedFromId: null },
    });
  }

  async move(ownerId: string, id: string, newParentId: string | null) {
    const node = await this.owned(ownerId, id);
    if (newParentId) {
      const parent = await this.owned(ownerId, newParentId);
      if (parent.type !== 'FOLDER') throw new BadRequestException('Target is not a folder');
      if (await this.isDescendant(id, newParentId)) {
        throw new BadRequestException('Cannot move a folder into itself');
      }
    }
    await this.assertNameFree(ownerId, newParentId, node.name, id);
    return this.prisma.fsNode.update({ where: { id }, data: { parentId: newParentId } });
  }

  private async owned(ownerId: string, id: string) {
    const node = await this.prisma.fsNode.findFirst({ where: { id, ownerId } });
    if (!node) throw new NotFoundException('Node not found');
    return node;
  }

  private async assertNameFree(
    ownerId: string,
    parentId: string | null,
    name: string,
    excludeId?: string,
  ) {
    const clash = await this.prisma.fsNode.findFirst({
      where: { ownerId, parentId, name, trashed: false, NOT: excludeId ? { id: excludeId } : undefined },
    });
    if (clash) throw new BadRequestException(`"${name}" already exists here`);
  }

  private async isDescendant(ancestorId: string, candidateId: string): Promise<boolean> {
    let current: string | null = candidateId;
    while (current) {
      if (current === ancestorId) return true;
      const node: { parentId: string | null } | null = await this.prisma.fsNode.findUnique({
        where: { id: current },
        select: { parentId: true },
      });
      current = node?.parentId ?? null;
    }
    return false;
  }
}
