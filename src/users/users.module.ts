import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/account.module.js';
import { StatsModule } from '../stats/stats.module.js';
import { UsersResolver } from './users.resolver.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [AccountsModule, StatsModule],
  providers: [UsersService, UsersResolver],
})
export class UsersModule {}
