import { Expose, Type } from 'class-transformer';
import { BaseDto } from './base-dto';
import { UserStatus } from '../types/enums';

/**
 * Public user response. Never includes provider tokens or IDs.
 */
export class UserResponseDto extends BaseDto {
  @Expose()
  email!: string;

  @Expose()
  name!: string;

  @Expose()
  picture?: string;

  @Expose()
  status!: UserStatus;

  @Expose()
  lastLoginAt?: Date;

  @Expose()
  @Type(() => Date)
  createdAt!: Date;

  @Expose()
  @Type(() => Date)
  updatedAt!: Date;
}
