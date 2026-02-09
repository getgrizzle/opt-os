/**
 * AI Content Analysis using Claude API
 * Generates specific update recommendations for underperforming pages.
 */

import Anthropic from '@anthropic-ai/sdk';
import type { OpportunityType, SuggestionType } from '@/types/database';

const anthropic = new Anthropic();

export interface ContentAnalysisInput {
  pageUrl: string;
  pageTitle: string;
  currentContent: string;
  opportunityType: OpportunityType;
  metrics: {
    impressions: number;
    clicks: number;
    ctr: number;
    averagePosition: number;
    trafficChange?: number;
  };
  topQueries?: { query: string; impressions: number; position: number }[];
}

export interface ContentSuggestion {
  type: SuggestionType;
  title: string;
  description: string;
  originalContent: string;
  suggestedContent: string;
  rationale: string;
  expectedImpact: string;
}

export async function analyzeContent(
  input: ContentAnalysisInput
): Promise<ContentSuggestion[]> {
  const systemPrompt = `You are an SEO content optimization expert. Analyze the provided web page content and performance data, then generate specific, actionable content update recommendations.

For each suggestion, provide:
1. The exact section of content to update (original)
2. The improved version (suggested)
3. Why this change will help (rationale)
4. Expected impact on traffic/rankings

Focus on these update types:
- **Freshness updates**: Add current year references, recent statistics, new examples
- **Semantic expansion**: Add related terms, answer related questions that competitors rank for
- **Structure improvements**: Better headers, FAQ sections, clearer formatting, featured snippet optimization

Be specific - don't give generic advice. Show exact before/after content changes.
Return your response as a JSON array of suggestions.`;

  const userPrompt = `Analyze this underperforming page and generate content update suggestions:

**Page URL**: ${input.pageUrl}
**Page Title**: ${input.pageTitle}
**Opportunity Type**: ${input.opportunityType}

**Current Metrics**:
- Impressions: ${input.metrics.impressions}
- Clicks: ${input.metrics.clicks}
- CTR: ${(input.metrics.ctr * 100).toFixed(2)}%
- Average Position: ${input.metrics.averagePosition.toFixed(1)}
${input.metrics.trafficChange ? `- Traffic Change: ${input.metrics.trafficChange > 0 ? '+' : ''}${input.metrics.trafficChange.toFixed(1)}%` : ''}

${input.topQueries?.length ? `**Top Search Queries**:\n${input.topQueries.map((q) => `- "${q.query}" (pos: ${q.position.toFixed(1)}, impressions: ${q.impressions})`).join('\n')}` : ''}

**Current Page Content**:
\`\`\`
${input.currentContent.slice(0, 8000)}
\`\`\`

Generate 2-4 specific content update suggestions as a JSON array with this structure:
[
  {
    "type": "freshness" | "semantic_expansion" | "structure_improvement",
    "title": "Brief title for the suggestion",
    "description": "What to change and why",
    "originalContent": "The exact original text to replace",
    "suggestedContent": "The improved replacement text",
    "rationale": "Why this specific change will improve performance",
    "expectedImpact": "Expected impact (e.g., '+15-25% CTR improvement')"
  }
]`;

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  });

  const textContent = response.content.find((c) => c.type === 'text');
  if (!textContent || textContent.type !== 'text') {
    throw new Error('No text response from Claude');
  }

  // Extract JSON from the response (handle markdown code blocks)
  const jsonMatch = textContent.text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error('Could not parse suggestions from Claude response');
  }

  const suggestions: ContentSuggestion[] = JSON.parse(jsonMatch[0]);
  return suggestions;
}

/**
 * Generate a summary comparison report for a page update.
 */
export async function generateImpactSummary(
  pageTitle: string,
  changes: string,
  metricsBefore: { impressions: number; clicks: number; ctr: number; position: number },
  metricsAfter: { impressions: number; clicks: number; ctr: number; position: number }
): Promise<string> {
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: `Write a brief (3-4 sentence) performance impact summary for a content update:

Page: ${pageTitle}
Changes made: ${changes}

Before (30-day avg): ${metricsBefore.impressions} impressions, ${metricsBefore.clicks} clicks, ${(metricsBefore.ctr * 100).toFixed(1)}% CTR, position ${metricsBefore.position.toFixed(1)}
After (30-day avg): ${metricsAfter.impressions} impressions, ${metricsAfter.clicks} clicks, ${(metricsAfter.ctr * 100).toFixed(1)}% CTR, position ${metricsAfter.position.toFixed(1)}

Be specific about the numbers and changes.`,
      },
    ],
  });

  const textContent = response.content.find((c) => c.type === 'text');
  return textContent && textContent.type === 'text' ? textContent.text : 'Impact summary unavailable.';
}
