import { Expose, Exclude, Transform } from 'class-transformer';

/**
 * Base DTO for all API response shapes.
 * Maps MongoDB `_id` to public `id` and excludes `__v`.
 */
export class BaseDto {
  @Expose({ name: 'id' })
  @Transform(({ obj }) => (obj._id ? String(obj._id) : obj.id))
  id!: string;

  @Exclude()
  __v!: number;
}
