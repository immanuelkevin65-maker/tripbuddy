/** Re-mounts on every tab switch so each section cascades in. */
export default function TripTabTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>
}
