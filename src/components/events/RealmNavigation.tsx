import type { CSSProperties } from "react";
import { YGGDRASIL_REALMS } from "@/config/realmVisuals";

interface RealmNavigationProps {
  activeRealmId: string | null;
  onJumpToRealm: (realmId: string) => void;
}

/**
 * Slim vertical realm quick-navigation rail on the right viewport edge (desktop).
 */
export function RealmNavigation({ activeRealmId, onJumpToRealm }: RealmNavigationProps) {
  return (
    <nav aria-label="Jump to Yggdrasil realm" className="yg-rail-nav">
      {YGGDRASIL_REALMS.map((realm) => {
        const isActive = activeRealmId === realm.id;
        return (
          <button
            key={realm.id}
            type="button"
            onClick={() => onJumpToRealm(realm.id)}
            style={{ "--dot-color": realm.primaryColor } as CSSProperties}
            aria-label={`Jump to ${realm.realmName} (${realm.subtitle})`}
            aria-current={isActive ? "true" : undefined}
            className={`yg-rail-dot cursor-pointer ${isActive ? "yg-rail-dot--active" : ""}`}
          >
            <span aria-hidden="true">{realm.runeGlyph}</span>
            <span className="yg-rail-tooltip">
              {realm.subtitle} · {realm.realmName}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
