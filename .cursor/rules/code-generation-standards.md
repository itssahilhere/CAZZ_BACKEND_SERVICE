# Code Generation Standards — CAZZ Email Service

Standards for generating services, controllers, DTOs, validations, and models. Aligned with Inventory Management patterns adapted for CAZZ.

---

## 1. DTO Generation

- Extend `BaseDto`
- Annotate every public field with `@Expose()`
- Use `@Type(() => NestedDto)` for nested objects/arrays
- Map via `toDto` / `toDtoList` only
- **Never** expose `token`, `encryptedAccessToken`, `encryptedRefreshToken`

```typescript
export class UserResponseDto extends BaseDto {
  @Expose()
  email!: string;

  @Expose()
  name!: string;
}
```

---

## 2. Service Generation

- Static class methods
- Accept Create/Update interfaces from `interfaces/`
- Return domain documents (not DTOs)
- Use `ErrorHandler.handleServiceError` / `throwError(ERROR_MESSAGES...)`

```typescript
export class ConnectedAccountService {
  static async create(data: ConnectedAccountCreate): Promise<ConnectedAccount> {
    try {
      // ...
    } catch (error) {
      ErrorHandler.handleServiceError(error, {
        serviceName: 'ConnectedAccountService',
        method: 'create',
      });
    }
  }
}
```

---

## 3. Controller Generation

- Call service → `toDto` → `ResponseUtil.success`
- Catch with `ErrorHandler.handleControllerError`

```typescript
static async create(req: Request, res: Response): Promise<void> {
  try {
    const result = await UserService.create(req.body);
    const dto = toDto(UserResponseDto, result);
    res.status(201).json(ResponseUtil.success(INFO_MESSAGES.USER.CREATED, dto));
  } catch (error) {
    ErrorHandler.handleControllerError(error, res, { method: 'create' });
  }
}
```

---

## 4. Validation Generation

- Joi schemas in `validations/{domain}-validation.ts`
- Export `create{Domain}Schema`, `update{Domain}Schema`, query/param schemas
- Custom `.messages({ ... })` per field
- Wire with `validateRequest` / `validateQuery` / `validateParams`

---

## 5. Model / Index Generation

- Interface-first schema
- Collection name from `COLLECTIONS`
- Indexes: **named only**, **required only**

```typescript
// Login / identity lookup by email
userSchema.index({ email: 1 }, { name: 'idx_user_email_unique', unique: true });
```

---

## 6. DRY Checklist

- [ ] Reuse `ResponseUtil`, `ErrorHandler`, `toDto`, `ERROR_MESSAGES`, `INFO_MESSAGES`
- [ ] Do not invent parallel response envelopes
- [ ] Do not add indexes without a concrete query/unique/TTL need
- [ ] Keep Create/Update/Query interfaces consistent with validation schemas
