function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

export function ClayCard({ as: Component = "section", className = "", children }) {
  return (
    <Component className={cx("clay-card rounded-[32px] p-6", className)}>
      {children}
    </Component>
  );
}

export function ClayButton({
  as: Component = "button",
  variant = "primary",
  className = "",
  children,
  ...props
}) {
  const variants = {
    primary:
      "clay-button bg-gradient-to-br from-[#8B5CF6] to-[#7C3AED] text-white hover:shadow-[14px_14px_28px_rgba(124,58,237,0.28)]",
    pink:
      "clay-button bg-gradient-to-br from-[#F472B6] to-[#DB2777] text-white hover:shadow-[14px_14px_28px_rgba(219,39,119,0.24)]",
    sky:
      "clay-button bg-gradient-to-br from-[#38BDF8] to-[#0EA5E9] text-white hover:shadow-[14px_14px_28px_rgba(14,165,233,0.22)]",
    emerald:
      "clay-button bg-gradient-to-br from-[#34D399] to-[#10B981] text-white hover:shadow-[14px_14px_28px_rgba(16,185,129,0.22)]",
    paid:
      "clay-button bg-gradient-to-br from-[#065F46] to-[#10B981] text-white hover:shadow-[14px_14px_28px_rgba(16,185,129,0.24)]",
    amber:
      "clay-button bg-gradient-to-br from-[#FBBF24] to-[#F59E0B] text-white hover:shadow-[14px_14px_28px_rgba(245,158,11,0.22)]",
    soft:
      "clay-card bg-white/72 text-[var(--clay-text)] hover:bg-white/86",
    ghost:
      "bg-white/45 text-[var(--clay-muted)] shadow-[inset_8px_8px_18px_rgba(185,177,203,0.24),inset_-8px_-8px_18px_rgba(255,255,255,0.72)] hover:bg-white/65 hover:text-[var(--clay-text)]",
    danger:
      "clay-card bg-rose-50/80 text-rose-600 hover:bg-rose-100/90",
  };

  return (
    <Component
      className={cx(
        "clay-focus inline-flex min-h-11 items-center justify-center gap-2 rounded-[24px] px-4 py-2 text-sm font-extrabold transition duration-200 hover:-translate-y-0.5 active:scale-95 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0",
        variants[variant] || variants.primary,
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
}

export function ClayIconOrb({
  icon: Icon,
  tone = "violet",
  className = "",
  iconClassName = "",
}) {
  const tones = {
    violet: "from-[#A78BFA] to-[#7C3AED]",
    pink: "from-[#F9A8D4] to-[#DB2777]",
    sky: "from-[#7DD3FC] to-[#0EA5E9]",
    emerald: "from-[#6EE7B7] to-[#10B981]",
    amber: "from-[#FDE68A] to-[#F59E0B]",
    slate: "from-[#CBD5E1] to-[#64748B]",
    rose: "from-[#FDA4AF] to-[#E11D48]",
  };

  return (
    <div
      className={cx(
        "clay-orb grid h-12 w-12 shrink-0 place-items-center rounded-[24px] bg-gradient-to-br text-white",
        tones[tone] || tones.violet,
        className
      )}
      aria-hidden="true"
    >
      {Icon && <Icon className={cx("h-5 w-5", iconClassName)} />}
    </div>
  );
}

export function ClaySectionHeader({
  eyebrow,
  title,
  description,
  icon,
  iconTone = "violet",
  action,
  className = "",
}) {
  return (
    <div
      className={cx(
        "mb-5 flex flex-col gap-4 md:flex-row md:items-start md:justify-between",
        className
      )}
    >
      <div className="flex items-start gap-4">
        {icon && <ClayIconOrb icon={icon} tone={iconTone} />}

        <div>
          {eyebrow && (
            <p className="text-sm font-extrabold text-[var(--clay-accent)]">
              {eyebrow}
            </p>
          )}

          <h2 className="mt-1 text-2xl font-black tracking-tight text-[var(--clay-text)]">
            {title}
          </h2>

          {description && (
            <p className="mt-2 max-w-2xl text-sm font-semibold leading-relaxed text-[var(--clay-muted)]">
              {description}
            </p>
          )}
        </div>
      </div>

      {action}
    </div>
  );
}

export function ClayField({ label, children, className = "" }) {
  return (
    <label className={cx("block", className)}>
      {label && (
        <span className="mb-2 block text-sm font-extrabold text-[var(--clay-text)]">
          {label}
        </span>
      )}
      {children}
    </label>
  );
}

export function ClayStatusBadge({
  tone = "muted",
  children,
  className = "",
}) {
  const tones = {
    muted: "bg-slate-100/80 text-slate-600",
    violet: "bg-violet-100/90 text-violet-700",
    pink: "bg-pink-100/90 text-pink-700",
    sky: "bg-sky-100/90 text-sky-700",
    emerald: "bg-emerald-100/90 text-emerald-700",
    amber: "bg-amber-100/90 text-amber-700",
    rose: "bg-rose-100/90 text-rose-700",
  };

  return (
    <span
      className={cx(
        "inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-extrabold shadow-[inset_3px_3px_8px_rgba(185,177,203,0.18),inset_-3px_-3px_8px_rgba(255,255,255,0.8)]",
        tones[tone] || tones.muted,
        className
      )}
    >
      {children}
    </span>
  );
}
