# Frontend Architecture - eBay Pro

> **Framework**: Next.js 15.1.3 (App Router)  
> **Language**: TypeScript 5.3.3  
> **Last Updated**: December 7, 2025

---

## Overview

The frontend is a Next.js 15 application using the App Router architecture with React Server Components. It provides a comprehensive UI for managing eBay listing generation workflows across two specialized verticals (Thrift Clothing and Motor Parts).

---

## Tech Stack Detail

### Core Framework
- **Next.js 15.1.3**: App Router, React Server Components, Server Actions
- **React 19.0.0**: Latest React with concurrent features
- **TypeScript 5.3.3**: Strict mode enabled

### Styling & UI
- **Tailwind CSS 3.4.1**: Utility-first CSS framework
- **PostCSS 8.4.33**: CSS processing
- **Autoprefixer 10.4.16**: CSS vendor prefixing
- **Custom Design System**: Reusable components in `src/components/`
- **Lucide React 0.468.0**: Icon library (replaces Heroicons)
- **clsx 2.1.0 + tailwind-merge 2.2.0**: Conditional class merging

### Forms & Validation
- **React Hook Form 7.49.3**: Form state management
- **Zod 3.22.4**: Schema validation
- **@hookform/resolvers 3.3.4**: Bridge between RHF and Zod

### File Handling
- **React Dropzone 14.2.3**: Drag-and-drop file uploads
- **File → Base64**: Client-side conversion for image preview/upload

### Authentication
- **NextAuth 4.24.5**: Authentication framework
- **JWT Strategy**: Token-based auth with HTTP-only cookies
- **Credential Provider**: Email/password login

### API Communication
- **Axios 1.6.5**: HTTP client
- **Custom API Layer**: `lib/api-client.ts`, `lib/api.ts`
- **SWR Pattern**: Implicit via hooks (future: explicit SWR integration)

### Utilities
- **date-fns 3.0.6**: Date formatting and manipulation

---

## Routing Structure (App Router)

### Public Routes
| Route | File Path | Purpose |
|-------|-----------|---------|
| `/` | `app/page.tsx` | Landing page / marketing |
| `/login` | `app/login/page.tsx` | User login form |
| `/register` | `app/register/page.tsx` | User registration |

### Protected Routes (Requires Auth)
| Route | File Path | Purpose |
|-------|-----------|---------|
| `/dashboard` | `app/dashboard/page.tsx` | Main dashboard with feature cards |
| `/upload` | `app/upload/page.tsx` | Batch image upload |
| `/batches` | `app/batches/page.tsx` | List all batches |
| `/batches/[id]` | `app/batches/[id]/page.tsx` | Batch detail view |
| `/listings` | `app/listings/page.tsx` | List all listings |
| `/listings/[id]` | `app/listings/[id]/page.tsx` | Single listing editor |
| `/exports` | `app/exports/page.tsx` | CSV export history |
| `/ai-listings/batch` | `app/ai-listings/batch/page.tsx` | AI batch processor (v2) |

### Store Management Routes [NEW]
| Route | File Path | Purpose |
|-------|-----------|---------|
| `/stores` | `app/stores/page.tsx` | List all user stores |
| `/stores/[id]` | `app/stores/[id]/page.tsx` | Store detail & settings |
| `/stores/[id]/monitoring` | `app/stores/[id]/monitoring/page.tsx` | Performance dashboard |
| `/stores/[id]/optimization` | `app/stores/[id]/optimization/page.tsx` | Optimization center |


---

## Page Breakdown

### `/` - Landing Page
- Marketing content
- Feature highlights
- CTA to login/register
- **Status**: [MVP] Basic layout

### `/login` - Login Page
- Email/password form
- NextAuth credential provider
- Redirect to dashboard on success
- **Status**: [MVP] Functional

### `/register` - Registration Page
- User registration form
- Validates email uniqueness
- Auto-login after registration
- **Status**: [MVP] Functional

### `/dashboard` - Main Dashboard
- Feature card grid:
  - Upload Images
  - View Batches
  - Manage Listings
  - Export CSV
  - AI Batch Listings (NEW)
- Quick stats (future: total batches, listings, exports)
- **Status**: [MVP] Functional

### `/upload` - Image Upload
- React Dropzone for drag-and-drop
- Image preview thumbnails
- Batch creation with name and vertical type
- File validation (size, type)
- Progress tracking
- **Status**: [MVP] Functional

### `/batches` - Batch List
- Table view of all batches
- Columns: Name, Vertical Type, Status, Created Date, Actions
- Filter by status and vertical type
- Pagination
- **Status**: [MVP] Basic list

### `/batches/[id]` - Batch Detail
- Display all images in batch
- Show batch metadata (vertical type, status, progress)
- List generated listings
- Link to individual listing editors
- Regenerate batch option
- **Status**: [WIP] Basic view

### `/listings` - Listing List
- Table view of all listings
- Columns: Title, Category, Vertical, Status, Price, Actions
- Search and filter
- Bulk actions (future: bulk edit, bulk export)
- **Status**: [MVP] Basic list

### `/listings/[id]` - Listing Editor
- Full CRUD for single listing
- Vertical-specific form sections
- Image gallery with reordering
- eBay validation status display
- Preview mode
- **Status**: [WIP] In development

### `/exports` - CSV Export Manager
- List of generated CSV files
- Download links
- Regenerate CSV option
- Export history with timestamps
- **Status**: [PLANNED]

### `/ai-listings/batch` - AI Batch Processor V2 [NEW]
- Complete AI-powered batch processing workflow
- **Features**:
  - Drag-and-drop image upload with previews
  - Vertical type toggle (Motor Parts ↔ Thrift Clothing)
  - AI analysis trigger with loading states
  - Rich editable forms for each detected item
  - 30+ fields for Thrift Clothing
  - 25+ fields for Motor Parts
  - Save all functionality (TODO: implement backend save)
- **Status**: [MVP] UI complete, backend integration pending

### `/stores` - Store List [NEW]
- Grid view of user's stores
- Store cards with name, eBay connection status, metrics
- Create new store button with modal form
- Filter by connection status
- **Status**: [NEW] Complete

### `/stores/[id]` - Store Detail [NEW]
- Store information and settings
- **Tabs/Sections**:
  - Overview: Store info, quick stats
  - eBay Connection: OAuth flow, token status, refresh
  - Settings: Auto-publish, monitoring interval, optimization mode
  - Team: Store users and roles (future)
- **Status**: [NEW] Complete

### `/stores/[id]/monitoring` - Monitoring Dashboard [NEW]
- Real-time performance tracking
- **Features**:
  - Store-level metrics summary cards
  - Listing health distribution chart
  - Listing health grid with search/filter
  - Performance trends over time
  - Health state indicators (excellent/good/fair/poor/critical)
- **Status**: [NEW] Complete

### `/stores/[id]/optimization` - Optimization Center [NEW]
- AI-driven optimization management
- **Features**:
  - Pending optimizations queue
  - Approval/rejection workflow with reasons
  - A/B test launcher
  - Active experiments view
  - Completed experiments with results
  - Before/after comparison
  - AI reasoning display
- **Status**: [NEW] Complete


---

## Component Library

### Layout Components
- **Root Layout** (`app/layout.tsx`): Global layout wrapper, NextAuth provider, metadata
- **Navigation**: Top nav with user menu (future component)
- **Sidebar**: Feature navigation (future component)

### Form Components (Batch Listings V2)

#### Shared Components
| Component | File | Purpose |
|-----------|------|---------|
| `ConditionSelector` | `components/batch-listings/ConditionSelector.tsx` | eBay condition dropdown (New, Used, Refurbished, etc.) |
| `DefectsInput` | `components/batch-listings/DefectsInput.tsx` | Manage list of defects/flaws |
| `ExtraItemSpecificsEditor` | `components/batch-listings/ExtraItemSpecificsEditor.tsx` | Key/value editor for flexible item specifics |
| `CompatibilityEditor` | `components/batch-listings/CompatibilityEditor.tsx` | Vehicle compatibility table (Motor Parts) |

#### Vertical-Specific Forms
| Component | File | Sections | Fields |
|-----------|------|----------|--------|
| `ThriftClothingItemForm` | `components/batch-listings/ThriftClothingItemForm.tsx` | 8 | 30+ |
| `MotorPartItemForm` | `components/batch-listings/MotorPartItemForm.tsx` | 7 | 25+ |

**ThriftClothingItemForm Sections**:
1. Core Listing (title, description, price, quantity)
2. Identity & Category (brand, product type, department)
3. Size & Fit (size type, size)
4. Material & Style (color, material, style, pattern)
5. Use & Occasion (season, occasion, vintage)
6. Measurements (chest, waist, hips, inseam, length, sleeve, shoulder, rise)
7. Condition (condition selector, defects input)
8. Extra Item Specifics (flexible key/value pairs)

**MotorPartItemForm Sections**:
1. Core Listing (title, description, price, quantity)
2. Identifiers (brand, MPN, OEM, interchange part numbers)
3. Part Details (part type, placement on vehicle)
4. Technical Specs (material, finish, color)
5. Specifications (warranty, performance part, vintage part, universal fitment)
6. Vehicle Compatibility (compatibility editor)
7. Extra Item Specifics (flexible key/value pairs)

### Listing Components (Legacy/Standard)
| Component | File | Purpose |
|-----------|------|---------|
| `ListingCard` | `components/listings/ListingCard.tsx` | Grid/list item display |
| `ListingForm` | `components/listings/ListingForm.tsx` | Basic listing editor (pre-v2) |
| `ImageGallery` | `components/listings/ImageGallery.tsx` | Image management |

### eBay Motors Components
| Component | File | Purpose |
|-----------|------|---------|
| `MotorPartsForm` | `components/ebay-motors/MotorPartsForm.tsx` | Motor parts editor (legacy) |
| `FitmentTable` | `components/ebay-motors/FitmentTable.tsx` | Vehicle compatibility display |

---

## State Management Strategy

### Current Approach
- **Local State**: React `useState` for component-level state
- **Form State**: React Hook Form for complex forms
- **Server State**: Direct API calls via Axios (no caching yet)
- **Authentication State**: NextAuth session management

### Future Improvements [PLANNED]
- **SWR or React Query**: For server state caching and synchronization
- **Zustand**: For complex client-side state (batch editing, multi-select)
- **Optimistic Updates**: For better UX on mutations

---

## API Client Architecture

### API Client Layer (`lib/api-client.ts`)
- Axios instance with base URL configuration
- Request/response interceptors
- JWT token injection from NextAuth session
- Error handling and retry logic
- Type-safe response handling

### API Functions (`lib/api.ts`)
- Typed API functions for all backend endpoints
- Request/response DTOs match backend contracts
- Error handling with user-friendly messages
- Examples:
  - `login(email, password)`
  - `register(userData)`
  - `uploadImages(files, batchName, verticalType)`
  - `getListings(filters)`
  - `updateListing(id, data)`

### Batch Listings API (`lib/batch-listings-api.ts`) [NEW]
- V2 API client for AI batch processing
- **Functions**:
  - `analyzeImages(images, batchType)`: Sends images to AI for analysis
  - Returns structured data for Thrift Clothing or Motor Parts

### Stores API (`lib/stores-api.ts`) [NEW]
- Store management API client
- **Functions**:
  - `getStores()`: List user's stores
  - `getStore(id)`: Get store details
  - `createStore(data)`: Create new store
  - `updateStore(id, data)`: Update store
  - `deleteStore(id)`: Delete store
  - `startEbayOAuth(storeId)`: Initiate eBay connection
  - `processEbayCallback(storeId, code)`: Handle OAuth callback
  - `refreshEbayToken(storeId)`: Refresh eBay tokens
  - `disconnectEbay(storeId)`: Remove eBay connection

### Monitoring API (`lib/monitoring-api.ts`) [NEW]
- Performance monitoring API client
- **Types**: `StoreMetricsSummary`, `ListingHealth`, `PerformanceMetricSnapshot`
- **Functions**:
  - `getStoreMetricsSummary(storeId)`: Store-level metrics
  - `getListingHealth(listingId)`: Individual listing health
  - `getListingPerformanceHistory(listingId, days)`: Historical data
  - `getHealthDistribution(storeId)`: Health state distribution

### Optimization API (`lib/optimization-api.ts`) [NEW]
- AI optimization API client
- **Types**: `OptimizationSummary`, `OptimizationActionDetail`, `ABTestResult`
- **Functions**:
  - `getOptimizationSummary(storeId)`: Summary stats
  - `getPendingActions(storeId)`: Pending approvals
  - `approveAction(actionId, asAbTest)`: Approve optimization
  - `rejectAction(actionId, reason)`: Reject with reason
  - `applyAction(actionId)`: Apply approved action
  - `getActiveExperiments(storeId)`: Active A/B tests
  - `getCompletedExperiments(storeId)`: Completed tests
  - `endExperiment(experimentId)`: End experiment early

### Custom Hooks (`lib/hooks/`)
- **`useAnalyzeImages`** (`lib/hooks/useAnalyzeImages.ts`):
  - React hook for AI batch analysis
  - Handles File → Base64 conversion
  - Loading and error states
  - Returns analyzed items for rendering in forms


---

## Type System

### Shared Types (`lib/types/`)

#### Core Types
- **`batch-listing-shared.ts`**:
  - `BatchType`: `'MOTOR_PARTS' | 'THRIFT_CLOTHING'`
  - `Condition`: eBay condition codes (New, Used, For parts, etc.)
  - `ItemSpecific`: `{ key: string; value: string }`
  - `Image`: `{ url: string; alt?: string; isPrimary?: boolean }`

#### Vertical-Specific Types
- **`thrift-clothing-batch.ts`**:
  - `ThriftClothingItem`: 30+ fields
  - `ClothingMeasurements`: chest, waist, hips, inseam, etc.
  - `ThriftClothingBatchRequest`: API request DTO
  - `ThriftClothingBatchResponse`: API response DTO

- **`motor-part-batch.ts`**:
  - `MotorPartItem`: 25+ fields
  - `VehicleCompatibility`: year, make, model, trim, engine, etc.
  - `MotorPartBatchRequest`: API request DTO
  - `MotorPartBatchResponse`: API response DTO

#### eBay Motors Types
- **`ebay-motors.ts`**:
  - `Fitment`: vehicle compatibility structure
  - `MotorsPart`: comprehensive motor part entity
  - `EbayCategory`: category metadata

---

## Styling Conventions

### Tailwind Utility Classes
- **Spacing**: Consistent use of Tailwind spacing scale (p-4, m-6, gap-4)
- **Colors**: Tailwind color palette (blue-500, gray-700, etc.)
- **Responsive**: Mobile-first design with `sm:`, `md:`, `lg:` breakpoints
- **Dark Mode**: Not implemented yet (future enhancement)

### Component Patterns
- **Card Pattern**: White background, rounded corners, shadow
  ```tsx
  <div className="bg-white rounded-lg shadow-md p-6">
  ```
- **Button Variants**: Primary (blue), Secondary (gray), Danger (red)
- **Form Layout**: Label above input, error message below
- **Grid Layouts**: Responsive grids with `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`

---

## Critical Frontend Rules

### DO
✅ Use TypeScript strict mode - no `any` types  
✅ Validate all forms with Zod schemas  
✅ Handle loading and error states explicitly  
✅ Use React Hook Form for complex forms  
✅ Prefer server components when possible (Next.js App Router)  
✅ Use semantic HTML (`<button>`, `<form>`, `<nav>`)  
✅ Add ARIA labels for accessibility  
✅ Keep components small and focused (<200 lines)  
✅ Extract reusable logic to custom hooks  

### DON'T
❌ Never store sensitive data in client state  
❌ Avoid inline styles - use Tailwind classes  
❌ Don't fetch data in useEffect - use server components or SWR  
❌ Never hardcode API URLs - use environment variables  
❌ Avoid prop drilling - use composition or context  
❌ Don't mutate state directly - use setState/React Hook Form  
❌ Avoid console.log in production code  

---

## Environment Variables

Frontend environment variables (`.env.local`):

```bash
# Backend API URL
NEXT_PUBLIC_API_URL=http://localhost:3001

# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-change-this-in-production
```

**Note**: All public env vars must be prefixed with `NEXT_PUBLIC_`

---

## Build & Deployment

### Development
```bash
npm run dev          # Start dev server on :3000
```

### Production Build
```bash
npm run build        # Next.js production build
npm run start        # Start production server
```

### Docker Build
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package.json .
RUN npm install
COPY . .
RUN npm run build
CMD ["npm", "start"]
```

---

## Testing Strategy [PLANNED]

### Unit Tests
- Component testing with React Testing Library
- Hook testing with `@testing-library/react-hooks`
- Utility function tests with Jest

### Integration Tests
- API client tests with MSW (Mock Service Worker)
- Form submission flows
- Authentication flows

### E2E Tests
- Playwright or Cypress
- Critical user journeys:
  - Upload → AI Analysis → Edit → Export

---

## Performance Considerations

### Current Optimizations
- Next.js automatic code splitting
- React Server Components for reduced client bundle
- Image optimization via Next.js `<Image>` component (TODO: implement)
- Lazy loading of heavy components (TODO: implement)

### Future Optimizations [PLANNED]
- SWR for request deduplication and caching
- Virtual scrolling for large listing tables
- Progressive image loading
- Service Worker for offline support
- Bundle size analysis and tree shaking

---

## Accessibility (a11y)

### Current Status
- Semantic HTML structure
- Basic ARIA labels on forms
- Keyboard navigation (native HTML)

### TODO [PLANNED]
- Screen reader testing
- Focus management for modals/dialogs
- High contrast mode support
- Keyboard shortcuts for power users
- WCAG 2.1 AA compliance audit

---

## Known Issues & Technical Debt

1. **No global error boundary**: App crashes on unhandled errors
2. **No loading skeletons**: Abrupt content shifts on load
3. **Inconsistent error messages**: Some are technical, not user-friendly
4. **No form auto-save**: Users lose data on accidental navigation
5. **No image optimization**: Large images slow down uploads
6. **Hard-coded strings**: Need i18n for internationalization
7. **No analytics**: Can't track user behavior or errors

---

## Future Enhancements

### Short-term [Q1 2026]
- Implement SWR for API caching
- Add global error boundary and toast notifications
- Implement loading skeletons for better UX
- Add form auto-save to localStorage
- Image optimization and compression

### Medium-term [Q2 2026]
- Dark mode support
- Listing templates and bulk editing
- Advanced search and filtering
- Real-time collaboration (WebSockets)
- Progressive Web App (PWA) features

### Long-term [2026+]
- Multi-language support (i18n)
- Mobile app (React Native code sharing)
- AI chat assistant for listing optimization
- Advanced analytics dashboard
- A/B testing framework

---

## Quick Reference: Key Frontend Files

| Purpose | File Path |
|---------|-----------|
| Root Layout | `apps/frontend/src/app/layout.tsx` |
| Landing Page | `apps/frontend/src/app/page.tsx` |
| Dashboard | `apps/frontend/src/app/dashboard/page.tsx` |
| AI Batch Upload | `apps/frontend/src/app/ai-listings/batch/page.tsx` |
| API Client | `apps/frontend/src/lib/api-client.ts` |
| Batch API | `apps/frontend/src/lib/batch-listings-api.ts` |
| Clothing Form | `apps/frontend/src/components/batch-listings/ThriftClothingItemForm.tsx` |
| Motor Parts Form | `apps/frontend/src/components/batch-listings/MotorPartItemForm.tsx` |
| Types (Clothing) | `apps/frontend/src/lib/types/thrift-clothing-batch.ts` |
| Types (Motor) | `apps/frontend/src/lib/types/motor-part-batch.ts` |
| Tailwind Config | `apps/frontend/tailwind.config.js` |
| Next.js Config | `apps/frontend/next.config.js` |

---

**For Backend Integration**: See [backend.md](./backend.md)  
**For Infrastructure**: See [infrastructure.md](./infrastructure.md)
