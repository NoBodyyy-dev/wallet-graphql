import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/account.module.js';
import { UsersResolver } from './users.resolver.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [AccountsModule],
  providers: [UsersService, UsersResolver],
})
export class UsersModule {}
