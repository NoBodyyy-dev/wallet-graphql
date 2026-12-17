import { Args, Query, Resolver } from '@nestjs/graphql';
import { User } from './models/user.model.js';
import { UsersService } from './users.service.js';

@Resolver(() => User)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => User, { nullable: true })
  user(
    @Args('name', { type: () => String }) name: string,
  ): Promise<User | null> {
    return this.usersService.findByName(name);
  }
}
