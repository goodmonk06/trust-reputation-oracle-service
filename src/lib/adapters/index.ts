// ============================================================================
// NOTIFICATION ADAPTER
// ============================================================================

export interface NotificationPayload {
  userId: string;
  title: string;
  message: string;
  type: 'badge_awarded' | 'threshold_crossed' | 'score_updated' | 'other';
  metadata?: Record<string, unknown>;
}

export interface INotificationAdapter {
  sendNotification(payload: NotificationPayload): Promise<void>;
  sendBulkNotifications(payloads: NotificationPayload[]): Promise<void>;
}

// ============================================================================
// EXTERNAL PROFILE ADAPTER
// ============================================================================

export interface ExternalProfile {
  externalId: string;
  email?: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface IExternalProfileAdapter {
  fetchProfile(externalId: string): Promise<ExternalProfile | null>;
  syncProfile(externalId: string): Promise<ExternalProfile>;
  batchFetchProfiles(externalIds: string[]): Promise<ExternalProfile[]>;
}

// ============================================================================
// SCORING PLUGIN
// ============================================================================

export interface Signal {
  type: string;
  value: number;
  weight: number;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export interface ScoringResult {
  score: number;
  breakdown: Record<string, unknown>;
}

export interface IScoringPlugin {
  name: string;
  description: string;
  computeScore(signals: Signal[], config?: Record<string, unknown>): Promise<ScoringResult>;
}

// ============================================================================
// SIGNAL SOURCE ADAPTER
// ============================================================================

export interface ExternalSignal {
  memberId: string;
  communityId: string;
  type: string;
  value: number;
  timestamp: Date;
  sourceSystem: string;
  sourceId?: string;
  metadata?: Record<string, unknown>;
}

export interface ISignalSourceAdapter {
  fetchSignals(params: {
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }): Promise<ExternalSignal[]>;
  subscribeToSignals(callback: (signal: ExternalSignal) => void): void;
  unsubscribe(): void;
}

// ============================================================================
// WEBHOOK ADAPTER
// ============================================================================

export interface WebhookEvent {
  event: string;
  timestamp: Date;
  data: Record<string, unknown>;
}

export interface IWebhookAdapter {
  sendWebhook(url: string, event: WebhookEvent): Promise<void>;
  registerWebhook(event: string, url: string): void;
  unregisterWebhook(event: string, url: string): void;
}

// ============================================================================
// ANALYTICS ADAPTER
// ============================================================================

export interface AnalyticsEvent {
  event: string;
  userId?: string;
  properties: Record<string, unknown>;
  timestamp: Date;
}

export interface IAnalyticsAdapter {
  trackEvent(event: AnalyticsEvent): Promise<void>;
  trackBulkEvents(events: AnalyticsEvent[]): Promise<void>;
}
