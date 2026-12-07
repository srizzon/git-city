// A faint dot grid behind a section. Decorative only; it never takes clicks.

const PITCH = 20;
const DOT = { backgroundImage: "radial-gradient(#26262d 1.5px, transparent 1.6px)", backgroundSize: `${PITCH}px ${PITCH}px` };

export default function DotGlow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`relative overflow-hidden ${className}`}>
      <div aria-hidden className="pointer-events-none absolute inset-0" style={DOT} />
      <div className="relative">{children}</div>
    </section>
  );
}
