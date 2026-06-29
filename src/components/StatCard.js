export default function StatCard({ title, value, icon: Icon, tone = 'emerald' }) {
  return (
    <section className={`stat-card tone-${tone}`}>
      <div>
        <span>{title}</span>
        <strong>{value}</strong>
      </div>
      {Icon ? <Icon size={24} strokeWidth={2.2} /> : null}
    </section>
  );
}
