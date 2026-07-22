# StoreReady — Frontend Developer Architecture Guide

This document maps out the system folder structure, data models, localStorage schemas, and design constraints of the StoreReady client dashboard.

---

## 📁 Directory Structure

```
frontend/
 ├── app/                       # Next.js App Router root
 │    ├── (auth)/               # User credentials, register business, logout actions
 │    ├── (dashboard)/          # Live store dashboards (BI analytics, inventory, CRM, orders)
 │    └── layout.tsx            # Global layout wrapper containing context providers
 ├── components/                # React visual components
 │    ├── ui/                   # Reusable shared element templates (barrel-exported)
 │    │    ├── PageHeader.tsx
 │    │    ├── SectionCard.tsx
 │    │    ├── EmptyState.tsx
 │    │    ├── ErrorPanel.tsx
 │    │    ├── StatCard.tsx
 │    │    ├── StatusBadge.tsx
 │    │    ├── Toast.tsx        # Toast notifications powered by portal
 │    │    └── Skeleton.tsx     # Animated loading skeletons
 │    ├── crm/                  # Milestone 8 CRM components
 │    ├── orders/               # Milestone 7 Orders management & fulfillment elements
 │    └── suppliers/            # Vendor directory components
 ├── hooks/                     # Custom React hooks
 │    ├── useLocalStorage.ts    # Safe, type-aware persistent state synchronizer
 │    ├── useDebounce.ts        # Search input throttle handler
 │    └── useToast.ts           # Access global portal toast alerts
 ├── lib/                       # Utility layer
 │    ├── api/                  # Axios fetch routines referencing backend database
 │    ├── constants/            # Central design metrics & status sequences
 │    ├── crm/                  # Loyalty calculations, points conversion, adjustments
 │    └── storage-keys.ts       # Central keys registry for localStorage versioning
 └── types/                     # Shared TypeScript interfaces
```

---

## 💾 Local Storage Key Policy

Every local browser overlay state key is version-pinned and registered in [`lib/storage-keys.ts`](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/storage-keys.ts):

*   **`storeready_crm_loyalty_v1`**: Holds customer notes, GST parameters, segmentation tags, custom transaction ledgers, and follow-up reminders lists.
*   **`storeready_crm_activity_v1`**: Stores customer account lifetime audit streams (registration, checkouts, conversions, tier upgrades).
*   **`storeready_crm_notifications_v1`**: Real-time business alerts log (upgrades, credited wallet, birthday match triggers).
*   **`sr_widget_layout_v1`**: Customized visual grid config parameters for the BI Analytics dashboard.
*   **`recent_imports`**: List of items imported by the merchant during store setup session.

---

## 🏆 CRM Loyalty Tiers Configuration

Configured inside [`lib/crm/loyalty-config.ts`](file:///c:/Users/vanya/Desktop/SStoreRReady/frontend/lib/crm/loyalty-config.ts):

| Tier Level | LTV Threshold | Stars Accent | Points Multiplier |
|:---|:---|:---|:---|
| **Bronze** | ₹0 | `★☆☆☆☆` | 1.0× |
| **Silver** | ₹5,000 | `★★☆☆☆` | 1.2× |
| **Gold** | ₹25,000 | `★★★☆☆` | 1.5× |
| **Platinum** | ₹75,000 | `★★★★☆` | 1.8× |
| **Diamond** | ₹2,00,000 | `★★★★★` | 2.0× |

*   **Rate**: 100 Reward points = ₹100 Store Credit (1:1 conversion ratio).

---

## 📈 Health Score Diagnostic Breakdown

Customer loyalty health score is a relative rank (0–100) calculated dynamically from checkouts:

1.  **Recency (Max 30 pts)**: Value matches days elapsed since last checkout. (Score is 30 if last order occurred ≤30 days ago, decaying to 0 past 90 days).
2.  **Frequency (Max 35 pts)**: Based on total completed checkouts. (7 pts per completed order, maxing out at 5 orders).
3.  **LTV Value (Max 15 pts)**: Calculated based on total currency spent. (1 pt per ₹2,500 LTV, maxing at ₹37,500 spent).
4.  **Refund Penalty (Subtracts 10 pts per refund)**: Direct deduction for return webhooks/refund logs.
