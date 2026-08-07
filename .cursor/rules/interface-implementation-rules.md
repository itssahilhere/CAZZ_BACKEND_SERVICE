# Interface-Implementation Consistency Rules

## Critical Rule

**ALWAYS ensure TypeScript interfaces match their actual implementations** (models, services, DTOs).

---

## Pattern (Interface-First)

```typescript
// 1. Define the interface
export interface ConnectedAccountToken {
  encryptedAccessToken: string;
  encryptedRefreshToken?: string;
  accessTokenExpiresAt?: Date;
  encryptionKeyVersion: number;
  tokenVersion: number;
}

// 2. Mongoose schema MUST match
const tokenSubdocSchema = new Schema<ConnectedAccountToken>({
  encryptedAccessToken: { type: String, required: true },
  encryptedRefreshToken: { type: String },
  accessTokenExpiresAt: { type: Date },
  encryptionKeyVersion: { type: Number, required: true },
  tokenVersion: { type: Number, required: true, default: 1 },
}, { _id: false });
```

---

## Checklist Before Commit

- [ ] Every interface property exists on the schema / return object
- [ ] Types match (`string` vs `Date`, optional `?` consistent)
- [ ] DTO `@Expose` fields match the public contract (and omit secrets)
- [ ] Create/Update interfaces use Inventory naming (`UserCreate`, not `ICreateUser`)

---

## Anti-Patterns

```typescript
// BAD — property name mismatch
interface User { pictureUrl: string }
// schema has `picture` → runtime undefined

// BAD — bypassing types
const data = result as any;

// GOOD — keep interface, schema, and DTO in lockstep
```

**When in doubt, check the model/service implementation first, then update the interface.**
