import { plainToInstance } from 'class-transformer';

/**
 * Deep-clone entity and normalize ObjectId-like values to strings
 * so class-transformer can map them reliably.
 */
function ensureObjectIdToString(obj: unknown): unknown {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj !== 'object') {
    return obj;
  }

  const copy = JSON.parse(JSON.stringify(obj)) as Record<string, unknown>;

  if (copy._id && typeof copy._id === 'object') {
    copy._id = String(copy._id);
  }

  for (const key of Object.keys(copy)) {
    const value = copy[key];
    if (value && typeof value === 'object') {
      if (Array.isArray(value)) {
        copy[key] = value.map((item) => ensureObjectIdToString(item));
      } else {
        copy[key] = ensureObjectIdToString(value);
      }
    }
  }

  return copy;
}

/**
 * Map a single entity to a response DTO.
 * Only fields decorated with @Expose are included.
 */
export function toDto<T, V>(dtoClass: new (...args: unknown[]) => T, entity: V): T {
  const processedEntity = ensureObjectIdToString(entity);
  return plainToInstance(dtoClass, processedEntity, {
    excludeExtraneousValues: true,
    enableImplicitConversion: true,
  });
}

/**
 * Map a list of entities to response DTOs.
 */
export function toDtoList<T, V>(dtoClass: new (...args: unknown[]) => T, entities: V[]): T[] {
  return entities.map((entity) => toDto(dtoClass, entity));
}
