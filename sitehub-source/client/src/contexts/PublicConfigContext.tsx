import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_PUBLIC_CONFIG, subscribePublicConfig, type PublicConfig } from "@/lib/db";
import { getSettings } from "@/config";
import { brl } from "@/lib/format";

interface Ctx {
  config: PublicConfig;
  loading: boolean;
  /** Preço formatado: usa o rótulo personalizado ou "R$ 99". */
  priceLabel: string;
}

const PublicConfigContext = createContext<Ctx>({
  config: DEFAULT_PUBLIC_CONFIG,
  loading: true,
  priceLabel: brl(DEFAULT_PUBLIC_CONFIG.price),
});

export function PublicConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<PublicConfig>(() => ({ ...DEFAULT_PUBLIC_CONFIG, brandName: getSettings().brandName }));
  const [loading, setLoading] = useState(true);

  useEffect(
    () =>
      subscribePublicConfig(c => {
        setConfig(c);
        setLoading(false);
      }),
    [],
  );

  const value = useMemo<Ctx>(
    () => ({ config, loading, priceLabel: config.priceLabel?.trim() || brl(config.price) }),
    [config, loading],
  );
  return <PublicConfigContext.Provider value={value}>{children}</PublicConfigContext.Provider>;
}

export const usePublicConfig = () => useContext(PublicConfigContext);
