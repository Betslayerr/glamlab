function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

export function DecoCard({ as: Component = "section", className = "", children }) {
  return (
    <Component className={cx("deco-card p-6", className)}>{children}</Component>
  );
}

export function DecoButton({
  as: Component = "button",
  variant = "outline",
  className = "",
  children,
  ...props
}) {
  const variants = {
    solid:
      "border border-[var(--deco-gold)] bg-[var(--deco-gold)] text-black hover:bg-[var(--deco-gold-bright)] hover:shadow-[var(--deco-glow-strong)]",
    black:
      "border border-black bg-black text-[var(--deco-gold-bright)] hover:border-[var(--deco-gold)] hover:bg-[var(--deco-gold)] hover:text-black hover:shadow-[var(--deco-glow-strong)]",
    light:
      "border border-[rgba(212,175,55,0.48)] bg-white text-[#241f14] hover:border-[var(--deco-gold)] hover:bg-[#fff8e7] hover:text-black hover:shadow-[0_8px_24px_rgba(36,31,20,0.1)]",
    outline:
      "border border-[var(--deco-gold)] bg-transparent text-[var(--deco-gold)] hover:bg-[var(--deco-gold)] hover:text-black hover:shadow-[var(--deco-glow-strong)]",
    ghost:
      "border border-[rgba(212,175,55,0.24)] bg-[rgba(20,20,20,0.5)] text-[var(--deco-ink)] hover:border-[var(--deco-gold)] hover:text-[var(--deco-gold)]",
    danger:
      "border border-[rgba(209,107,107,0.7)] bg-transparent text-[var(--deco-danger)] hover:bg-[rgba(209,107,107,0.16)]",
  };

  return (
    <Component
      className={cx(
        "deco-focus inline-flex min-h-12 items-center justify-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] transition duration-300 disabled:border-[rgba(136,136,136,0.28)] disabled:bg-[rgba(136,136,136,0.12)] disabled:text-[rgba(242,240,228,0.38)]",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
}

export function DecoIconFrame({ icon: Icon, className = "", iconClassName = "" }) {
  return (
    <div
      className={cx(
        "grid h-11 w-11 shrink-0 rotate-45 place-items-center border border-[var(--deco-gold)] bg-[rgba(212,175,55,0.12)] text-[var(--deco-gold)] shadow-[var(--deco-glow)]",
        className
      )}
      aria-hidden="true"
    >
      {Icon && <Icon className={cx("h-5 w-5 -rotate-45", iconClassName)} />}
    </div>
  );
}

export function DecoSectionHeader({
  eyebrow,
  title,
  description,
  icon,
  action,
  tone = "dark",
  className = "",
}) {
  const isLight = tone === "light";

  return (
    <div
      className={cx(
        "mb-5 flex flex-col gap-4 md:flex-row md:items-start md:justify-between",
        className
      )}
    >
      <div className="flex items-start gap-4">
        {icon && <DecoIconFrame icon={icon} />}

        <div>
          {eyebrow && (
            <p className="deco-divider text-xs font-bold uppercase tracking-[0.24em] text-[var(--deco-gold)]">
              {eyebrow}
            </p>
          )}

          <h2
            className={cx(
              "font-display mt-2 text-2xl uppercase tracking-[0.18em]",
              isLight ? "text-black" : "text-[var(--deco-ink)]"
            )}
          >
            {title}
          </h2>

          {description && (
            <p
              className={cx(
                "mt-2 max-w-2xl text-sm leading-relaxed",
                isLight ? "text-[#6e6658]" : "text-[var(--deco-muted)]"
              )}
            >
              {description}
            </p>
          )}
        </div>
      </div>

      {action}
    </div>
  );
}

export function DecoField({ label, children, className = "" }) {
  return (
    <label className={cx("block", className)}>
      {label && <span className="deco-label">{label}</span>}
      {children}
    </label>
  );
}

export function DecoStatusBadge({
  tone = "neutral",
  children,
  className = "",
}) {
  const tones = {
    neutral: "border-[rgba(212,175,55,0.45)] text-[var(--deco-ink)]",
    gold: "border-[var(--deco-gold)] text-[var(--deco-gold)]",
    blue: "border-[rgba(102,154,196,0.7)] text-[#9cc4e4]",
    success: "border-[rgba(129,201,149,0.72)] text-[var(--deco-success)]",
    warning: "border-[rgba(229,181,103,0.75)] text-[var(--deco-warning)]",
    danger: "border-[rgba(209,107,107,0.75)] text-[var(--deco-danger)]",
    muted: "border-[rgba(136,136,136,0.45)] text-[var(--deco-muted)]",
  };

  return (
    <span
      className={cx(
        "inline-flex w-fit items-center border bg-[rgba(10,10,10,0.42)] px-3 py-1 text-xs font-bold uppercase tracking-[0.16em]",
        tones[tone] || tones.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}
