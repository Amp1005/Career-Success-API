export default function RiskBadge({ level }) {
  const styles = {
    High:   'bg-red-50 text-red-700 border border-red-200',
    Medium: 'bg-amber-50 text-amber-700 border border-amber-200',
    Low:    'bg-green-50 text-green-700 border border-green-200',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[level] || styles.Low}`}>
      {level}
    </span>
  )
}


// ""temp === riskbadge""