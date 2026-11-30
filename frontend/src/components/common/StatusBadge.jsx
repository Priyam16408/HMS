const styles = {
  success: "success",
  danger: "danger",
  warning: "warning",
  neutral: "neutral"
};

export default function StatusBadge({ children, tone = "neutral" }) {
  return <span className={`status-badge ${styles[tone] || styles.neutral}`}>{children}</span>;
}
