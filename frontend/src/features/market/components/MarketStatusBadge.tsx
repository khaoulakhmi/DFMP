import Badge from "@/shared/components/atoms/badge";
import { useI18n } from "@/shared/i18n/useI18n";
import type { MarketStatus } from "@/shared/types/market.types";
import { marketStatusConfig } from "../market.utils";

type Props = {
  status: MarketStatus;
  size?: "sm" | "md";
};

const MarketStatusBadge = ({ status, size = "sm" }: Props) => {
  const { t } = useI18n();
  const config = marketStatusConfig[status];

  return (
    <Badge label={t(config.label)} variant={config.variant} size={size} dot />
  );
};

export default MarketStatusBadge;
