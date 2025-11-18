import { logger } from '../logger';
import {
  INotificationAdapter,
  NotificationPayload,
  IExternalProfileAdapter,
  ExternalProfile,
  IScoringPlugin,
  Signal,
  ScoringResult,
  ISignalSourceAdapter,
  ExternalSignal,
  IWebhookAdapter,
  WebhookEvent,
  IAnalyticsAdapter,
  AnalyticsEvent,
} from './index';

// ============================================================================
// NO-OP IMPLEMENTATIONS (Stub implementations for now)
// ============================================================================

export class NoOpNotificationAdapter implements INotificationAdapter {
  async sendNotification(payload: NotificationPayload): Promise<void> {
    logger.debug('NoOp notification', { payload });
  }

  async sendBulkNotifications(payloads: NotificationPayload[]): Promise<void> {
    logger.debug('NoOp bulk notifications', { count: payloads.length });
  }
}

export class NoOpExternalProfileAdapter implements IExternalProfileAdapter {
  async fetchProfile(externalId: string): Promise<ExternalProfile | null> {
    logger.debug('NoOp fetch profile', { externalId });
    return null;
  }

  async syncProfile(externalId: string): Promise<ExternalProfile> {
    logger.debug('NoOp sync profile', { externalId });
    throw new Error('External profile sync not configured');
  }

  async batchFetchProfiles(externalIds: string[]): Promise<ExternalProfile[]> {
    logger.debug('NoOp batch fetch profiles', { count: externalIds.length });
    return [];
  }
}

export class NoOpSignalSourceAdapter implements ISignalSourceAdapter {
  async fetchSignals(): Promise<ExternalSignal[]> {
    logger.debug('NoOp fetch signals');
    return [];
  }

  subscribeToSignals(): void {
    logger.debug('NoOp subscribe to signals');
  }

  unsubscribe(): void {
    logger.debug('NoOp unsubscribe from signals');
  }
}

export class NoOpWebhookAdapter implements IWebhookAdapter {
  async sendWebhook(url: string, event: WebhookEvent): Promise<void> {
    logger.debug('NoOp send webhook', { url, event: event.event });
  }

  registerWebhook(event: string, url: string): void {
    logger.debug('NoOp register webhook', { event, url });
  }

  unregisterWebhook(event: string, url: string): void {
    logger.debug('NoOp unregister webhook', { event, url });
  }
}

export class NoOpAnalyticsAdapter implements IAnalyticsAdapter {
  async trackEvent(event: AnalyticsEvent): Promise<void> {
    logger.debug('NoOp track event', { event: event.event });
  }

  async trackBulkEvents(events: AnalyticsEvent[]): Promise<void> {
    logger.debug('NoOp track bulk events', { count: events.length });
  }
}

// ============================================================================
// EXAMPLE SCORING PLUGINS
// ============================================================================

/**
 * Default weighted average scoring plugin
 */
export class WeightedAverageScoringPlugin implements IScoringPlugin {
  name = 'weighted_average';
  description = 'Computes score as weighted average of signal values';

  async computeScore(signals: Signal[], config?: Record<string, unknown>): Promise<ScoringResult> {
    const weights = (config?.weights as Record<string, number>) || {};

    let weightedSum = 0;
    let totalWeight = 0;

    for (const signal of signals) {
      const typeWeight = weights[signal.type] || 1.0;
      const effectiveWeight = signal.weight * typeWeight;
      weightedSum += signal.value * effectiveWeight;
      totalWeight += effectiveWeight;
    }

    const score = totalWeight > 0 ? weightedSum / totalWeight : 0;

    return {
      score,
      breakdown: {
        totalSignals: signals.length,
        weightedSum,
        totalWeight,
        algorithm: this.name,
      },
    };
  }
}

/**
 * Time-decay scoring plugin (more recent signals weighted higher)
 */
export class TimeDecayScoringPlugin implements IScoringPlugin {
  name = 'time_decay';
  description = 'Weights recent signals more heavily using exponential decay';

  async computeScore(signals: Signal[], config?: Record<string, unknown>): Promise<ScoringResult> {
    const decayFactor = (config?.decayFactor as number) || 0.95; // Per day decay
    const weights = (config?.weights as Record<string, number>) || {};

    const now = new Date();
    let weightedSum = 0;
    let totalWeight = 0;

    for (const signal of signals) {
      const typeWeight = weights[signal.type] || 1.0;
      const daysAgo = (now.getTime() - signal.timestamp.getTime()) / (1000 * 60 * 60 * 24);
      const timeDecay = Math.pow(decayFactor, daysAgo);
      const effectiveWeight = signal.weight * typeWeight * timeDecay;

      weightedSum += signal.value * effectiveWeight;
      totalWeight += effectiveWeight;
    }

    const score = totalWeight > 0 ? weightedSum / totalWeight : 0;

    return {
      score,
      breakdown: {
        totalSignals: signals.length,
        weightedSum,
        totalWeight,
        decayFactor,
        algorithm: this.name,
      },
    };
  }
}

// ============================================================================
// PLUGIN REGISTRY
// ============================================================================

class PluginRegistry {
  private scoringPlugins: Map<string, IScoringPlugin> = new Map();

  registerScoringPlugin(plugin: IScoringPlugin): void {
    this.scoringPlugins.set(plugin.name, plugin);
    logger.info(`Registered scoring plugin: ${plugin.name}`);
  }

  getScoringPlugin(name: string): IScoringPlugin | undefined {
    return this.scoringPlugins.get(name);
  }

  listScoringPlugins(): IScoringPlugin[] {
    return Array.from(this.scoringPlugins.values());
  }
}

export const pluginRegistry = new PluginRegistry();

// Register default plugins
pluginRegistry.registerScoringPlugin(new WeightedAverageScoringPlugin());
pluginRegistry.registerScoringPlugin(new TimeDecayScoringPlugin());
