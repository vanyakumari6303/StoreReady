# ADR-002: Class-based Engine Dependency Injection

## Status
Approved

## Context
A stateless engine prevents mocking, slows down unit testing, and couples integrations to hardcoded drivers.

## Decision
The core execution engine is defined as a concrete class `PromotionEngine` implementing `IPromotionEngine`. It requires repository persistence and configs to be passed explicitly via its constructor.

## Consequences
- **Positive**: Extremely easy to mock database operations. Swapping between LocalStorage and dynamic FastAPI endpoints is achieved by supplying another class mapping `IPromotionRepository`.
- **Negative**: Instantiation requires constructor arguments; resolved by exposing a `createPromotionEngine()` default factory helper.
