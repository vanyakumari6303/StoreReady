# StoreReady Promotions Architecture Spec

This specification details the structural design, components interactions, and database storage envelopes for the enterprise Promotions module.

---

## 🏛️ Component Architecture Design

The engine follows clean strategy delegation and registries architectures:

```
               ┌───────────────────────────────┐
               │    PromotionEngine Class      │
               └───────────────┬───────────────┘
                               │
               ┌───────────────┼───────────────┐
               ▼               ▼               ▼
      ┌────────────────┐┌──────────────┐┌──────────────┐
      │  RuleRegistry  ││  Strategy    ││Analytics     │
      │  (Eligibility) ││  Registry    ││Plugins      │
      └────────────────┘└──────────────┘└──────────────┘
```

1. **Eligibility Rules (RuleRegistry)**: Individual rules (`CustomerTierRule`, `MinimumSubtotalRule`, etc.) evaluate criteria sequentially.
2. **Pricing Math (StrategyRegistry)**: Dynamic calculations are delegated to pure strategy classes matching the promotion category.
3. **Pluggable Analytics**: Analytics are compiled dynamically by looping through a collection of registered plugin objects.
4. **Event Bus**: Asynchronous lifecycle indicators are emitted to `promotionEventBus` for audit ledger tracing.

---

## 🚀 Execution Flow Matrix

Every cart pricing checkout pipeline executes in this order:
1. Validate Customer details.
2. Validate Cart lines.
3. Fetch active tenant promotions.
4. Check scheduling constraints.
5. Evaluate customer rules via `RuleRegistry`.
6. Filter out ineligible campaigns.
7. Sort matching campaigns by priority rank (ASC).
8. Resolve stacking exclusion criteria.
9. Compute pricing discount using strategies.
10. Deduct available wallet balances.
11. Compute GST (tax).
12. Generate Step-by-step receipt steps log.
13. Return immutable execution invoice metadata.
