import React from "react";

const ShimmerBar = ({ widthClass = "w-36", isAdmin = false }) => (
  <div
    className={`${widthClass} h-[1.5px] rounded-full overflow-hidden relative ${
      isAdmin ? "bg-neutral-200" : "bg-primary/12"
    }`}
    aria-hidden="true"
  >
    <div
      className="absolute inset-y-0 left-0 w-2/5 rounded-full animate-lux-sweep"
      style={{
        background: isAdmin
          ? "linear-gradient(90deg, transparent, #171717, transparent)"
          : "linear-gradient(90deg, transparent, #c5a880, #83254e, #d97398, transparent)",
      }}
    />
  </div>
);

/**
 * Centralized editorial loader for storefront (luxury hairline + serif lockup) and admin (minimal SaaS bar).
 * @param {object} props
 * @param {boolean} [props.fullscreen=true]
 * @param {"fullscreen"|"page"|"inline"} [props.variant]
 * @param {"storefront"|"admin"} [props.tone="storefront"]
 * @param {string} [props.message]
 * @param {string} [props.subtext]
 */
const LuxuryLoader = ({
  fullscreen = true,
  variant,
  tone = "storefront",
  message,
  subtext,
}) => {
  const mode = variant || (fullscreen ? "fullscreen" : "page");
  const isAdmin = tone === "admin";
  const label =
    mode === "fullscreen"
      ? subtext || message || (isAdmin ? "Loading workspace" : "")
      : message || subtext || "Loading";

  if (mode === "inline") {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2.5 py-7 text-center select-none ${
          isAdmin ? "text-neutral-500 text-[11px]" : "text-primary/65 text-xs"
        }`}
        role="status"
        aria-label={label}
      >
        <ShimmerBar widthClass="w-24" isAdmin={isAdmin} />
        {label && <span className="font-medium tracking-wide">{label}</span>}
      </div>
    );
  }

  const content = isAdmin ? (
    <div className="flex flex-col items-center justify-center gap-3 text-center select-none px-4">
      <span className="text-[11px] font-semibold tracking-[0.18em] uppercase text-neutral-900">
        Tiana Luxora
      </span>
      <ShimmerBar widthClass="w-32" isAdmin />
      {label && (
        <span className="text-[11px] font-medium text-neutral-400">
          {label}
        </span>
      )}
    </div>
  ) : (
    <div className="flex flex-col items-center justify-center gap-5 text-center select-none px-6 animate-fade-in">
      {mode === "fullscreen" ? (
        <div className="flex flex-col items-center gap-1.5">
          <span className="font-serif text-2xl sm:text-3xl font-bold tracking-[0.32em] text-primary uppercase">
            Tiana Luxora
          </span>
          <span className="text-[9px] tracking-[0.42em] uppercase text-primary/45 font-medium">
            Parfums de Luxe
          </span>
        </div>
      ) : (
        <span className="font-serif text-lg tracking-[0.24em] text-primary/80 uppercase">
          Tiana Luxora
        </span>
      )}

      <ShimmerBar widthClass={mode === "fullscreen" ? "w-44 sm:w-52" : "w-36"} />

      {label && (
        <span className="text-[10px] tracking-[0.22em] uppercase font-medium text-primary/50">
          {label}
        </span>
      )}
    </div>
  );

  if (mode === "fullscreen") {
    if (isAdmin) {
      return (
        <div
          className="admin-portal fixed inset-0 z-50 flex items-center justify-center bg-neutral-50"
          role="status"
          aria-label={label || "Loading workspace"}
        >
          {content}
        </div>
      );
    }

    return (
      <div
        className="fixed inset-0 z-[99999] flex items-center justify-center transition-opacity duration-300"
        style={{
          background:
            "radial-gradient(ellipse at center, #fff5f8 0%, #fae6ee 60%, #f4d4e2 100%)",
        }}
        role="status"
        aria-label="Loading Tiana Luxora"
      >
        {content}
      </div>
    );
  }

  return (
    <div
      className={`w-full flex items-center justify-center py-12 ${
        isAdmin ? "min-h-[45svh]" : "min-h-[55svh]"
      }`}
      role="status"
      aria-label={label}
    >
      {content}
    </div>
  );
};

export default LuxuryLoader;
