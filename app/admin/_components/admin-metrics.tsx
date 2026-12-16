import { Icon, type IconName } from "@/components/ui/icon";
import styles from "../admin-dashboard.module.css";

type Metric = { label: string; value: number; icon: IconName; tone?: "amber" | "green" | "blue" };
const number = new Intl.NumberFormat("id-ID");

export function AdminMetrics({ metrics, label }: { metrics: readonly Metric[]; label: string }) {
  return (
    <dl className={styles.metrics} aria-label={label}>
      {metrics.map((metric) => (
        <div key={metric.label} className={styles.metric} data-tone={metric.tone ?? "blue"}>
          <span className={styles.metricIcon}><Icon name={metric.icon} size={19} /></span>
          <dt>{metric.label}</dt>
          <dd>{number.format(metric.value)}</dd>
        </div>
      ))}
    </dl>
  );
}
