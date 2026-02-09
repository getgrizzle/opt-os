interface StatCardProps {
  label: string;
  value: string;
  change?: number;
  changeLabel?: string;
}

export function StatCard({ label, value, change, changeLabel }: StatCardProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
      {change !== undefined && (
        <p
          className={`mt-1 text-sm ${
            change > 0
              ? 'text-green-600'
              : change < 0
              ? 'text-red-600'
              : 'text-gray-500'
          }`}
        >
          {change > 0 ? '+' : ''}
          {change.toFixed(1)}%{changeLabel ? ` ${changeLabel}` : ''}
        </p>
      )}
    </div>
  );
}
