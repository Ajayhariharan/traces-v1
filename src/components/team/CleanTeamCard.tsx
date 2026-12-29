export interface TeamEntry {
  id: string;
  name: string;
  role: string;
  subtitle: string;
  photoUrl?: string;
  phone?: string;
}

export function CleanTeamCard({
  member,
  compact = false,
}: {
  member: TeamEntry;
  compact?: boolean;
}) {
  const initials = member.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <article
      className={`group relative mx-auto w-full ${
        compact ? "max-w-[240px]" : "max-w-[290px]"
      }`}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#0b1316] shadow-[0_22px_52px_rgba(0,0,0,0.82)]">
        {member.photoUrl ? (
          <img
            src={member.photoUrl}
            alt={member.name}
            loading="eager"
            decoding="async"
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(ellipse_at_50%_40%,#1d2b2e_0%,#0a1114_100%)] text-[#D4B074]">
            <span
              className={`font-display font-bold tracking-widest opacity-85 ${
                compact ? "text-3xl" : "text-5xl"
              }`}
            >
              {initials}
            </span>
            <span className="mt-1.5 px-3 text-center font-mono-hud text-[9.5px] font-semibold tracking-[0.16em] text-[#6EE7B7]/80 uppercase">
              {member.subtitle}
            </span>
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent"
        />
      </div>

      <div className="mt-3 px-1 text-center">
        <p
          className={`break-words leading-snug font-display font-bold tracking-wide text-[#F2ECE1] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] ${
            compact ? "text-sm" : "text-base sm:text-lg"
          }`}
        >
          {member.name}
        </p>
        <p
          className={`mt-0.5 break-words leading-relaxed font-mono-hud font-semibold tracking-[0.12em] text-[#D4B074] uppercase ${
            compact ? "text-[9px]" : "text-[10px] sm:text-[11px]"
          }`}
        >
          <span>{member.role}</span>
          {member.subtitle && member.subtitle !== member.role ? (
            <span className="block text-[#A1D0B5]">{member.subtitle}</span>
          ) : null}
        </p>
      </div>
    </article>
  );
}
