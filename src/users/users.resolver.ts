import { Args, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { AccountsService } from '../accounts/account.service.js';
import { Account } from '../accounts/models/account.model.js';
import { MonthlyStat } from '../stats/models/monthly-stat.model.js';
import { StatsService } from '../stats/stats.service.js';
import { User } from './models/user.model.js';
import { UsersService } from './users.service.js';

@Resolver(() => User)
export class UsersResolver {
  constructor(
    private readonly usersService: UsersService,
    private readonly accountsService: AccountsService,
    private readonly statsService: StatsService,
  ) {}

  @Query(() => User, { nullable: true })
  user(
    @Args('name', { type: () => String }) name: string,
  ): Promise<User | null> {
    return this.usersService.findByName(name);
  }

  @ResolveField(() => [Account])
  accounts(@Parent() user: User): Promise<Account[]> {
    return this.accountsService.findByUserId(user.id);
  }

  @ResolveField(() => [MonthlyStat])
  monthlyStats(@Parent() user: User): Promise<MonthlyStat[]> {
    return this.statsService.findMonthlyByUserId(user.id);
  }
}
