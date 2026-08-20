/**
 * Slow-drifting apricot light behind the glass. The frosted panels above
 * refract this layer, which is what makes the material read as glass.
 */
export function AuroraAmbience() {
  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden">
      <div
        className="glass-glow animate-aurora-a size-[62vmax] bg-aurora-1"
        style={{ top: "-12vmax", left: "-10vmax" }}
      />
      <div
        className="glass-glow animate-aurora-b size-[48vmax] bg-aurora-2"
        style={{ top: "16vh", right: "-12vmax" }}
      />
      <div
        className="glass-glow animate-aurora-a size-[42vmax] bg-aurora-3"
        style={{ bottom: "-12vmax", left: "18vw", animationDuration: "30s" }}
      />
      <div
        className="glass-glow animate-aurora-b size-[36vmax] bg-aurora-4"
        style={{ bottom: "-6vmax", right: "6vw", animationDuration: "38s" }}
      />
      <div className="noise-overlay" />
    </div>
  );
}
