import { motion } from "motion/react";

export default function StatCard({ label, value, detail, icon: Icon, tone = "cyan", delay = 0 }) {
  return <motion.article className={`stat-card tone-${tone}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.42, delay }}>
    <div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={17} /></span></div>
    <strong>{value}</strong>
    <small>{detail}</small>
  </motion.article>;
}
