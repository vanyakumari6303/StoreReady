# ADR-004: Typed Asynchronous Event Bus

## Status
Approved

## Context
Fulfillment, orders audit tracking, and system notifications should hook into promotions application milestones without introducing direct circular loops inside the PromotionEngine.

## Decision
Create a lightweight typed `promotionEventBus` singleton. The engine and repository publish milestone indicators (applied, deleted, exported) and allow other modules to subscribe later.

## Consequences
- **Positive**: Complete loose coupling. Core engine code remains untouched as notification modules are added.
- **Negative**: Harder to debug flow sequences compared to sequential blocking calls.
