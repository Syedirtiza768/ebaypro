# System Context Documentation

> **Purpose**: Living documentation layer for eBay Pro system architecture  
> **Audience**: AI agents, developers, system architects  
> **Status**: Active, auto-updated with code changes  
> **Last Major Update**: December 7, 2025

---

## What is System Context Documentation?

This is a **mandatory, always-up-to-date architectural documentation layer** that serves as the **FIRST source of truth** for understanding the eBay Pro system. It is designed to be:

1. **Read-first**: Every AI prompt or developer task MUST read these docs first
2. **Auto-updated**: When code changes, documentation changes in the same commit
3. **Navigable**: Organized by layer (frontend, backend, infra) and domain (clothing, motors)
4. **Actionable**: Contains file paths, API endpoints, and exact implementation details

---

## Documentation Structure

### 📋 Index (START HERE)
**File**: [`index.md`](./index.md)

**Purpose**: High-level system overview and navigation hub

**Contains**:
- System summary and purpose
- Tech stack overview (frontend, backend, infrastructure)
- High-level architecture diagram
- Domain map with 1-2 sentence descriptions
- Quick reference to key files and modules
- Links to all other context documents

**When to read**: 
- First time understanding the system
- Need quick reference to system capabilities
- Routing a new feature request to the right domain

---

### 🎨 Frontend Layer
**File**: [`frontend.md`](./frontend.md)

**Purpose**: Complete Next.js frontend architecture

**Contains**:
- Tech stack detail (Next.js, React, Tailwind, etc.)
- Routing structure (all pages with purposes)
- Component library (shared components, form components, etc.)
- State management strategy
- API client architecture and custom hooks
- Type system (shared types, vertical-specific types)
- Styling conventions and patterns
- Critical frontend rules (DO/DON'T)
- Environment variables
- Build & deployment

**When to read**:
- Building new frontend features
- Debugging UI issues
- Understanding API integration
- Adding new pages or components

---

### ⚙️ Backend Layer
**File**: [`backend.md`](./backend.md)

**Purpose**: Complete NestJS backend architecture

**Contains**:
- Tech stack detail (NestJS, TypeORM, BullMQ, etc.)
- Module architecture (11 modules with responsibilities)
- Database schema summary (entities, enums, relations)
- API endpoint summary (all REST endpoints)
- Configuration & environment variables
- Entry points (main.ts, workers.main.ts)
- Critical backend rules (DO/DON'T)
- Testing strategy
- Performance optimizations
- Security measures

**When to read**:
- Building new backend features
- Understanding database schema
- Debugging API issues
- Adding new modules or services
- Working with AI processing or eBay integration

---

### 🏗️ Infrastructure Layer
**File**: [`infrastructure.md`](./infrastructure.md)

**Purpose**: Deployment, DevOps, and infrastructure architecture

**Contains**:
- Technology stack (Docker, PostgreSQL, Redis, S3, etc.)
- Environments (dev, sandbox, production)
- Docker Compose configuration
- Dockerfile details
- Database management (migrations)
- Storage configuration (MinIO, AWS S3)
- External API integration (OpenAI, eBay)
- CI/CD pipeline (planned)
- Monitoring & logging (planned)
- Backup & disaster recovery
- Security infrastructure
- Scaling strategy
- Cost optimization

**When to read**:
- Setting up local development
- Deploying to production
- Configuring external services
- Troubleshooting infrastructure issues
- Optimizing performance or costs

---

### 👕 Thrift Clothing Domain
**File**: [`domains-thrift-clothing.md`](./domains-thrift-clothing.md)

**Purpose**: Complete specification for used/vintage clothing vertical

**Contains**:
- Business rules and product scope
- Data quality requirements and eBay compliance
- Entity structure (30+ clothing-specific fields)
- AI processing pipeline (prompt strategy, extraction rules)
- Frontend components (ThriftClothingItemForm with 8 sections)
- Backend services (thrift-clothing.service.ts)
- eBay integration (category mapping, item specifics)
- User workflows (upload, analyze, edit, export)
- Measurement standards and validation rules
- Common challenges and solutions
- Performance metrics and accuracy
- Future enhancements

**When to read**:
- Working on clothing-related features
- Debugging clothing AI extraction
- Understanding clothing measurements
- Building clothing-specific UI
- Implementing clothing CSV export

---

### 🚗 Motor Parts Domain
**File**: [`domains-motor-parts.md`](./domains-motor-parts.md)

**Purpose**: Complete specification for eBay Motors parts vertical

**Contains**:
- Business rules and product scope
- Data quality requirements and eBay Motors compliance
- Entity structure (25+ motor parts fields, fitment data)
- AI processing pipeline (prompt strategy, MPN extraction)
- Frontend components (MotorPartItemForm, CompatibilityEditor)
- Backend services (motor-parts.service.ts)
- eBay Motors integration (compatibility API, fitment)
- User workflows (upload, analyze, add vehicles, export)
- Fitment data standards (year/make/model tables)
- Common challenges and solutions
- Performance metrics and accuracy
- Future enhancements

**When to read**:
- Working on motor parts features
- Debugging motor parts AI extraction
- Understanding vehicle compatibility
- Building motors-specific UI
- Implementing fitment validation

---

## How to Use These Docs

### For AI Agents (GitHub Copilot, etc.)

**MANDATORY WORKFLOW**:

1. **READ FIRST**: Load `index.md` at start of every session
2. **ROUTE**: Use domain map to identify affected modules
3. **DIVE DEEP**: Read relevant layer docs (frontend.md, backend.md, etc.)
4. **DOMAIN CONTEXT**: Read domain-specific docs if working on vertical features
5. **UPDATE**: When making changes, update docs in same commit

**Example Flow**:
```
User: "Add a new field for clothing listings to track designer status"

AI Actions:
1. Read index.md → Identify "Thrift Clothing" domain
2. Read domains-thrift-clothing.md → Understand clothing fields
3. Read backend.md → Find listing.entity.ts location
4. Read frontend.md → Find ThriftClothingItemForm component
5. Make code changes (add field to entity, service, form)
6. Update domains-thrift-clothing.md → Add designer field to field list
7. Commit code + documentation together
```

---

### For Developers

**On Onboarding**:
1. Read `index.md` for system overview
2. Read `frontend.md` and `backend.md` for architecture
3. Read `infrastructure.md` for local setup
4. Skim domain docs to understand verticals

**On Feature Work**:
1. Check `index.md` → Identify affected domain
2. Read domain-specific doc for context
3. Read layer docs (frontend/backend) for implementation details
4. Implement feature
5. Update documentation if architecture changes

**On Debugging**:
1. Check relevant layer doc (frontend.md, backend.md, infrastructure.md)
2. Use "Quick Reference" sections for file paths
3. Use "Troubleshooting" sections for common issues

---

## Documentation Rules

### When to Update

**MUST UPDATE** in these scenarios:
- ✅ Add new domain or vertical
- ✅ Add/rename/move modules, entities, routes
- ✅ Introduce new external integration
- ✅ Change major workflows or data flows
- ✅ Deprecate or remove important features
- ✅ Change environment variables or configuration
- ✅ Modify database schema (add/remove fields)

**NO UPDATE NEEDED** for:
- ❌ Minor bug fixes (no architectural impact)
- ❌ Styling tweaks (unless new pattern introduced)
- ❌ Simple text changes (copy, error messages)
- ❌ Adding individual tests (unless new strategy)

### How to Update

1. **Edit in same commit**: Documentation changes are part of feature commits
2. **Keep it accurate**: Docs must match code reality, not aspirations
3. **Be concise**: Bullet points > paragraphs
4. **Use stable identifiers**: File paths, module names, function names
5. **Mark status**: Use `[MVP]`, `[WIP]`, `[PLANNED]`, `[DEPRECATED]` tags

---

## Quick Navigation

| I want to... | Read this doc |
|--------------|---------------|
| Understand the system | [`index.md`](./index.md) |
| Build a frontend feature | [`frontend.md`](./frontend.md) |
| Build a backend feature | [`backend.md`](./backend.md) |
| Deploy or configure | [`infrastructure.md`](./infrastructure.md) |
| Work on clothing features | [`domains-thrift-clothing.md`](./domains-thrift-clothing.md) |
| Work on motor parts features | [`domains-motor-parts.md`](./domains-motor-parts.md) |
| Find a specific file | Quick Reference tables in each doc |
| Troubleshoot an issue | Troubleshooting sections in layer docs |

---

## Document Maintenance

### Who Maintains This?
- **AI Agents**: Auto-update when making code changes
- **Developers**: Update when adding major features
- **Tech Leads**: Review and ensure accuracy during code reviews

### Review Cycle
- **Weekly**: Quick scan for outdated information
- **Per Release**: Full review and accuracy check
- **On Incidents**: Update if architecture gaps discovered

### Version Control
- Documentation lives in Git with code
- Changes tracked in commit history
- Use conventional commits: `docs: update frontend context with new batch upload flow`

---

## Future Documentation Additions

### Planned Docs
- `domains-analytics.md` - Analytics and reporting domain (future)
- `domains-payments.md` - Payment processing domain (future)
- `testing.md` - Comprehensive testing strategy
- `api-reference.md` - Auto-generated OpenAPI spec
- `troubleshooting.md` - Common issues and solutions

---

## Feedback & Improvement

This documentation system is designed to evolve. If you find:
- **Outdated information**: Update it immediately
- **Missing information**: Add it to the relevant doc
- **Confusing structure**: Propose reorganization
- **Better patterns**: Share and document them

**Goal**: Make this the most useful, accurate, and essential documentation layer for the eBay Pro system.

---

**Last Updated**: December 7, 2025  
**Maintained by**: AI Agents + Development Team  
**Status**: ✅ Active and Enforced
