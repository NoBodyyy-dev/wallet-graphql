import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class User {
  id!: number;

  @Field(() => String)
  name!: string;
}
