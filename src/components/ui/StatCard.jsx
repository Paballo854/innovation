export default function StatCard({ label, value, sub, icon, color = 'brand' }) {
  const colors = {
    brand: 'bg-brand-50 text-brand-600',
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    purple: 'bg-purple-50 text-purple-600',
  }
  return (
    <div className="card p-5 flex items-start gap-4">
      {icon && (
        <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${colors[color]}`}>
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <div className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-0.5">{label}</div>
        <div className="font-display font-bold text-2xl text-surface-900 leading-tight">{value}</div>
        {sub && <div className="text-xs text-surface-400 mt-0.5">{sub}</div>}
      </div>
    </div>
  )
}
