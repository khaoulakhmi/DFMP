import { useState } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { FiRefreshCw, FiRepeat } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import Button from "@/shared/components/atoms/button";
import { useI18n } from "@/shared/i18n/useI18n";
import type { Market } from "@/shared/types/market.types";
import { formatDuration, formatMarketDate } from "../../market.utils";
import ContractPeriodDialog from "./ContractPeriodDialog";
import { DetailCard, InfoRow } from "./DetailCard";
import MarketLifecycleBadge from "./MarketLifecycleBadge";
import RenewMarketDialog from "./RenewMarketDialog";

type Props = {
  market: Market;
  canManage: boolean;
};

/**
 * Contract period and lifecycle, with the lifecycle actions. Which actions
 * show comes from the backend's `lifecycle.can*` flags and the user's role.
 */
const MarketContractCard = ({ market, canManage }: Props) => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<"renew" | "period" | null>(null);
  const { lifecycle } = market;

  const remaining = (() => {
    const days = lifecycle.daysRemaining;
    if (
      days === null ||
      lifecycle.status === "REPLACED" ||
      market.status !== "APPROVED"
    )
      return null;
    if (days < 0) return t("markets.contract.expiredSince", { count: -days });
    if (days === 0) return t("markets.contract.lastDay");
    return t("markets.contract.daysRemaining", { count: days });
  })();

  const showRenew = canManage && lifecycle.canRenew;
  const showReplace = canManage && lifecycle.canReplace;
  const showPeriod = canManage && lifecycle.canSetContractPeriod;

  return (
    <DetailCard title={t("markets.contract.title")}>
      <Box mb={3}>
        <MarketLifecycleBadge lifecycle={lifecycle} />
      </Box>

      <InfoRow
        label={t("markets.form.startDate")}
        value={formatMarketDate(market.startDate)}
      />
      <InfoRow
        label={t("markets.form.endDate")}
        value={formatMarketDate(market.endDate)}
      />
      <InfoRow
        label={t("markets.form.duration")}
        value={
          market.startDate
            ? formatDuration(t, market.startDate, market.endDate)
            : t("markets.lifecycle.PERIOD_NOT_SET")
        }
      />
      {remaining && (
        <Text
          mt={2}
          fontSize="xs"
          color={
            lifecycle.status === "EXPIRED"
              ? "error.600"
              : lifecycle.status === "EXPIRING"
                ? "warning.700"
                : "neutral.500"
          }
        >
          {remaining}
        </Text>
      )}

      {(showRenew || showReplace || showPeriod) && (
        <Flex
          direction="column"
          gap={2}
          mt={4}
          pt={4}
          borderTop="1px solid"
          borderColor="neutral.100"
        >
          {showPeriod && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setDialog("period")}
            >
              {t("markets.period.action")}
            </Button>
          )}
          {showRenew && (
            <Button type="button" size="sm" onClick={() => setDialog("renew")}>
              <Flex justify="center" align="center" gap={2}>
                <FiRefreshCw />
                {t("markets.renew.action")}
              </Flex>
            </Button>
          )}
          {showReplace && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/markets/${market.id}/replace`)}
            >
              <Flex justify="center" align="center" gap={2}>
                <FiRepeat />
                {t("markets.replace.action")}
              </Flex>
            </Button>
          )}
        </Flex>
      )}

      {market.endDate && (
        <RenewMarketDialog
          market={market}
          open={dialog === "renew"}
          onClose={() => setDialog(null)}
        />
      )}
      <ContractPeriodDialog
        market={market}
        open={dialog === "period"}
        onClose={() => setDialog(null)}
      />
    </DetailCard>
  );
};

export default MarketContractCard;
