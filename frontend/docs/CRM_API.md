# CRM & Loyalty Platform API

The following API signatures are supported by the `CrmEngine` module.

---

## 🏛️ Interfaces

### 1. `ICrmEngine`
```typescript
export interface ICrmEngine {
  processActivity(customerId: string, type: ActivityEventType, metadata?: Record<string, any>): Promise<CrmActivityResult>;
  simulateActivity(customerId: string, type: ActivityEventType, metadata?: Record<string, any>): Promise<CrmActivityResult>;
  calculateCLV(customerId: string): Promise<CustomerCLV>;
  generateRecommendations(customerId: string): Promise<ProductRecommendation[]>;
}
```

### 2. `ICrmRepository`
```typescript
export interface ICrmRepository {
  getProfile(customerId: string): Promise<LoyaltyProfile>;
  saveProfile(profile: LoyaltyProfile): Promise<LoyaltyProfile>;
  getActivities(customerId: string): Promise<ActivityEvent[]>;
  saveActivity(event: ActivityEvent): Promise<ActivityEvent>;
  logEvent(tenantId: string, details: string): Promise<void>;
  subscribe(callback: () => void): () => void;
}
```
