# ADR-005: Strategy & Plugin Registry

## Status
Approved

## Context
Adding discount math configurations or BI yield charts variables directly inside calculation functions creates monolithic switch blocks.

## Decision
Pricing algorithms and analytics aggregators are registered into decoupled registry singletons (`ruleRegistry`, `analyticsRegistry`, `registry`).

## Consequences
- **Positive**: Isolated responsibilities. Writing or removing code paths requires only registering another subclass.
- **Negative**: Adds multiple boilerplate classes.
