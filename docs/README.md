# PolyU FYP Documentation Index

Welcome to the technical documentation for the PolyU FYP Conversational Robot Platform.

## Documents

1. **[Architecture Overview](./architecture.md)** — Three-tier topology, service boundaries, interface abstractions, and runtime deployment layout.
2. **[System Design](./system-design.md)** — End-to-end request lifecycle, sequence diagrams, context-window management, error recovery, and design trade-offs.
3. **[Database Schema (`robot_db.db`)](./database-schema.md)** — SQLite DDL, entity-relationship diagram, indexes, cascade rules, and query patterns used by `domain-service`.
4. **[Robot Reply Service API (`robot-reply-service`)](./robot-reply-service-api.md)** — Stateless Flask proxy endpoints on port `8081`, `IReplyModel` abstraction, and switching between `LocalGemmaAdapter` and `MockReplyAdapter`.
5. **[Domain Service API (`domain-service`)](./domain-service-api.md)** — Node.js + TypeScript + Express REST API contracts and Controllers → Services → Repositories layering.
6. **[Frontend PWA (`frontend/user-web`)](./user-web-pwa.md)** — Vite + React + TypeScript + `react-router-dom` Progressive Web App architecture, routes, offline caching, and install flow.
