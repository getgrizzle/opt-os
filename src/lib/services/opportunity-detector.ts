/**
 * Opportunity Detection Engine
 * Identifies pages that need content updates based on performance patterns.
 */

import { createServiceClient } from '@/lib/supabase/server';
import type { OpportunityType, OpportunityDetails } from '@/types/database';

interface DetectedOpportunity {
  pageId: string;
  type: OpportunityType;
  priorityScore: number;
  details: OpportunityDetails;
}

/**
 * Run all opportunity detection checks for a site.
 */
export async function detectOpportunities(siteId: string): Promise<{
  detected: number;
  byType: Record<string, number>;
}> {
  const supabase = createServiceClient();

  // Get all pages for this site with their metrics
  const { data: pages } = await supabase
    .from('pages')
    .select('id, url, path, title, last_content_update')
    .eq('site_id', siteId);

  if (!pages || pages.length === 0) return { detected: 0, byType: {} };

  const opportunities: DetectedOpportunity[] = [];

  for (const page of pages) {
    // Get recent and historical metrics for comparison
    const { data: recentMetrics } = await supabase
      .from('performance_metrics')
      .select('*')
      .eq('page_id', page.id)
      .eq('source', 'gsc')
      .order('date', { ascending: false })
      .limit(90); // ~3 months of daily data

    if (!recentMetrics || recentMetrics.length < 2) continue;

    // Split into recent (last month) and previous (2-3 months ago)
    const midpoint = Math.floor(recentMetrics.length / 2);
    const recentHalf = recentMetrics.slice(0, midpoint);
    const olderHalf = recentMetrics.slice(midpoint);

    const recentAvg = averageMetrics(recentHalf);
    const olderAvg = averageMetrics(olderHalf);

    // Check 1: Declining traffic (20%+ drop)
    if (olderAvg.clicks > 5) {
      const trafficChange = ((recentAvg.clicks - olderAvg.clicks) / olderAvg.clicks) * 100;
      if (trafficChange <= -20) {
        opportunities.push({
          pageId: page.id,
          type: 'declining_traffic',
          priorityScore: calculatePriority(olderAvg.clicks, Math.abs(trafficChange)),
          details: {
            current_traffic: recentAvg.clicks,
            previous_traffic: olderAvg.clicks,
            traffic_change_percent: trafficChange,
            potential_improvement: Math.abs(trafficChange),
          },
        });
      }
    }

    // Check 2: High impressions, low CTR
    if (recentAvg.impressions > 100 && recentAvg.ctr < 0.02) {
      const expectedCtr = getExpectedCtr(recentAvg.position);
      if (recentAvg.ctr < expectedCtr * 0.6) {
        opportunities.push({
          pageId: page.id,
          type: 'low_ctr',
          priorityScore: calculatePriority(recentAvg.impressions, (expectedCtr - recentAvg.ctr) * 100),
          details: {
            current_ctr: recentAvg.ctr,
            expected_ctr: expectedCtr,
            impressions: recentAvg.impressions,
            current_position: recentAvg.position,
            potential_improvement: ((expectedCtr - recentAvg.ctr) / recentAvg.ctr) * 100,
          },
        });
      }
    }

    // Check 3: Near page one (positions 5-15)
    if (recentAvg.position >= 5 && recentAvg.position <= 15 && recentAvg.impressions > 50) {
      opportunities.push({
        pageId: page.id,
        type: 'near_page_one',
        priorityScore: calculatePriority(recentAvg.impressions, (15 - recentAvg.position) * 10),
        details: {
          current_position: recentAvg.position,
          impressions: recentAvg.impressions,
          current_traffic: recentAvg.clicks,
          potential_improvement: estimatePositionImprovement(recentAvg.position, recentAvg.impressions),
        },
      });
    }

    // Check 4: Stale content (unchanged 12+ months, still getting traffic)
    if (page.last_content_update) {
      const daysSinceUpdate = Math.floor(
        (Date.now() - new Date(page.last_content_update).getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSinceUpdate >= 365 && recentAvg.clicks > 2) {
        opportunities.push({
          pageId: page.id,
          type: 'stale_content',
          priorityScore: calculatePriority(recentAvg.clicks, daysSinceUpdate / 30),
          details: {
            days_since_update: daysSinceUpdate,
            current_traffic: recentAvg.clicks,
            impressions: recentAvg.impressions,
            potential_improvement: 20, // Conservative estimate
          },
        });
      }
    }
  }

  // Store opportunities in database (upsert to avoid duplicates)
  const byType: Record<string, number> = {};

  for (const opp of opportunities) {
    // Check if we already have an active opportunity of this type for this page
    const { data: existing } = await supabase
      .from('opportunities')
      .select('id')
      .eq('page_id', opp.pageId)
      .eq('type', opp.type)
      .not('status', 'in', '("rejected","implemented")')
      .single();

    if (existing) {
      // Update existing opportunity
      await supabase
        .from('opportunities')
        .update({
          priority_score: opp.priorityScore,
          details: opp.details,
        })
        .eq('id', existing.id);
    } else {
      // Create new opportunity
      await supabase.from('opportunities').insert({
        page_id: opp.pageId,
        type: opp.type,
        status: 'detected',
        priority_score: opp.priorityScore,
        details: opp.details,
      });
    }

    byType[opp.type] = (byType[opp.type] || 0) + 1;
  }

  return { detected: opportunities.length, byType };
}

// Helper functions

function averageMetrics(metrics: { clicks: number; impressions: number; ctr: number; average_position: number }[]) {
  const count = metrics.length;
  if (count === 0) return { clicks: 0, impressions: 0, ctr: 0, position: 0 };

  return {
    clicks: metrics.reduce((sum, m) => sum + m.clicks, 0) / count,
    impressions: metrics.reduce((sum, m) => sum + m.impressions, 0) / count,
    ctr: metrics.reduce((sum, m) => sum + m.ctr, 0) / count,
    position: metrics.reduce((sum, m) => sum + m.average_position, 0) / count,
  };
}

/**
 * Priority score: traffic volume * potential improvement percentage.
 * Higher score = more impactful opportunity.
 */
function calculatePriority(volume: number, improvementPercent: number): number {
  return Math.round(volume * (improvementPercent / 100) * 100) / 100;
}

/**
 * Expected CTR based on average position (industry benchmarks).
 */
function getExpectedCtr(position: number): number {
  const ctrByPosition: Record<number, number> = {
    1: 0.286,
    2: 0.158,
    3: 0.112,
    4: 0.078,
    5: 0.053,
    6: 0.038,
    7: 0.029,
    8: 0.022,
    9: 0.018,
    10: 0.015,
  };

  const rounded = Math.min(Math.max(Math.round(position), 1), 10);
  return ctrByPosition[rounded] || 0.01;
}

/**
 * Estimate traffic improvement from position improvement.
 */
function estimatePositionImprovement(currentPosition: number, impressions: number): number {
  const currentCtr = getExpectedCtr(currentPosition);
  const targetCtr = getExpectedCtr(Math.max(currentPosition - 3, 1));
  return Math.round(impressions * (targetCtr - currentCtr));
}
