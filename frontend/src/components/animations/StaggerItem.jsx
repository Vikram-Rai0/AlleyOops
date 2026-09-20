export default function StaggerItem({ children, className = "", mobileIndex: _mobileIndex = 0 }) {
  return <div className={className}>{children}</div>;
}
