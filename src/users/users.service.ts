import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { User } from './models/user.model.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByName(name: string): Promise<User | null> {
    return this.prisma.user.findFirst({ where: { name } });
  }
}
