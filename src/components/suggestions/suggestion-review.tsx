'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { UpdateSuggestion, SuggestionType } from '@/types/database';

interface SuggestionReviewProps {
  suggestions: UpdateSuggestion[];
  onApprove: (id: string, editedContent?: string) => void;
  onReject: (id: string) => void;
  loading?: boolean;
}

const typeLabels: Record<SuggestionType, string> = {
  freshness: 'Freshness Update',
  semantic_expansion: 'Semantic Expansion',
  structure_improvement: 'Structure Improvement',
};

const typeVariants: Record<SuggestionType, 'info' | 'success' | 'warning'> = {
  freshness: 'info',
  semantic_expansion: 'success',
  structure_improvement: 'warning',
};

export function SuggestionReview({
  suggestions,
  onApprove,
  onReject,
  loading,
}: SuggestionReviewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState('');

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-gray-200 bg-white">
        <p className="text-sm text-gray-500">Loading suggestions...</p>
      </div>
    );
  }

  if (suggestions.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-gray-200 bg-white">
        <p className="text-sm text-gray-500">No suggestions yet</p>
        <p className="mt-1 text-xs text-gray-400">
          Generate suggestions from the Opportunities page
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {suggestions.map((suggestion) => {
        const isExpanded = expandedId === suggestion.id;
        const isEditing = editingId === suggestion.id;

        return (
          <div
            key={suggestion.id}
            className="rounded-lg border border-gray-200 bg-white"
          >
            {/* Header */}
            <div
              className="flex cursor-pointer items-start justify-between p-4"
              onClick={() => setExpandedId(isExpanded ? null : suggestion.id)}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Badge variant={typeVariants[suggestion.type]}>
                    {typeLabels[suggestion.type]}
                  </Badge>
                  <Badge
                    variant={
                      suggestion.status === 'approved'
                        ? 'success'
                        : suggestion.status === 'rejected'
                        ? 'danger'
                        : 'default'
                    }
                  >
                    {suggestion.status}
                  </Badge>
                </div>
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  {suggestion.title}
                </h3>
                <p className="mt-1 text-xs text-gray-600">
                  {suggestion.description}
                </p>
              </div>
              <span className="text-gray-400">{isExpanded ? '\u25B2' : '\u25BC'}</span>
            </div>

            {/* Expanded content */}
            {isExpanded && (
              <div className="border-t border-gray-200 p-4">
                {/* Rationale */}
                <div className="mb-4">
                  <h4 className="text-xs font-medium uppercase text-gray-500">
                    Rationale
                  </h4>
                  <p className="mt-1 text-sm text-gray-700">
                    {suggestion.rationale}
                  </p>
                </div>

                {/* Expected Impact */}
                <div className="mb-4">
                  <h4 className="text-xs font-medium uppercase text-gray-500">
                    Expected Impact
                  </h4>
                  <p className="mt-1 text-sm font-medium text-green-700">
                    {suggestion.expected_impact}
                  </p>
                </div>

                {/* Before / After comparison */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-xs font-medium uppercase text-gray-500">
                      Original Content
                    </h4>
                    <div className="mt-1 max-h-48 overflow-auto rounded bg-red-50 p-3 text-xs text-gray-700">
                      <pre className="whitespace-pre-wrap">
                        {suggestion.original_content || 'N/A'}
                      </pre>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xs font-medium uppercase text-gray-500">
                      Suggested Content
                      {suggestion.status === 'draft' && (
                        <button
                          className="ml-2 text-blue-600 hover:underline"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingId(isEditing ? null : suggestion.id);
                            setEditedContent(suggestion.suggested_content || '');
                          }}
                        >
                          {isEditing ? 'Cancel edit' : 'Edit'}
                        </button>
                      )}
                    </h4>
                    {isEditing ? (
                      <textarea
                        className="mt-1 h-48 w-full rounded border border-blue-300 p-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={editedContent}
                        onChange={(e) => setEditedContent(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <div className="mt-1 max-h-48 overflow-auto rounded bg-green-50 p-3 text-xs text-gray-700">
                        <pre className="whitespace-pre-wrap">
                          {suggestion.suggested_content || 'N/A'}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                {suggestion.status === 'draft' && (
                  <div className="mt-4 flex gap-2 border-t border-gray-200 pt-4">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        onApprove(
                          suggestion.id,
                          isEditing ? editedContent : undefined
                        );
                        setEditingId(null);
                      }}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReject(suggestion.id);
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
