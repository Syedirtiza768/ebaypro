/**
 * Store-related enums for multi-tenant SaaS functionality
 */

export enum StoreStatus {
  PENDING_SETUP = 'pending_setup',
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  DEACTIVATED = 'deactivated',
}

export enum PricingStrategy {
  AGGRESSIVE = 'aggressive',      // Undercut competitors for fast sales
  BALANCED = 'balanced',          // Market-based pricing
  HIGH_MARGIN = 'high_margin',    // Premium pricing, slower sales
}

export enum AutomationLevel {
  MANUAL = 'manual',              // All changes require approval
  SEMI_AUTO = 'semi_auto',        // Optimizations require approval
  FULL_AUTO = 'full_auto',        // Auto-apply all optimizations
}

export enum StoreUserRole {
  OWNER = 'owner',
  MANAGER = 'manager',
  LISTER = 'lister',
  VIEWER = 'viewer',
}
