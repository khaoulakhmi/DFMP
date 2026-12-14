import { Box, Flex, Text } from "@chakra-ui/react";
import { useI18n } from "@/shared/i18n/useI18n";
import type { Market } from "@/shared/types/market.types";
import { useMarketProvider } from "@/shared/hooks/useMarketQueries";
import { DetailCard, InfoRow, InlineError } from "./DetailCard";

const legalForms = new Set([
  "SARL",
  "EURL",
  "SNC",
  "SPA",
  "SA",
  "ETS",
  "EPE",
  "EPIC",
]);

// "SARL El Baraka" -> "EB": skip the legal form, keep two initials.
const companyInitials = (company: string) => {
  const words = company
    .trim()
    .split(/\s+/)
    .filter((word) => !legalForms.has(word.toUpperCase()));
  const initials = words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
  return initials || company.charAt(0).toUpperCase() || "?";
};

const display = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === "" ? "—" : String(value);

type Props = {
  provider: Market["provider"];
};

const MarketSupplierCard = ({ provider }: Props) => {
  const { t } = useI18n();
  const details = useMarketProvider(provider.id);
  const full = details.data;
  const isLoading = details.isLoading;

  return (
    <DetailCard title={t("markets.detail.supplier")}>
      {/* Name and representative come with the market, so they show at once. */}
      <Flex align="center" gap={3} mb={4}>
        <Flex
          w="12"
          h="12"
          flexShrink={0}
          align="center"
          justify="center"
          bg="secondary.50"
          color="secondary.700"
          borderRadius="lg"
          fontWeight="bold"
          fontSize="md"
          aria-hidden
        >
          {companyInitials(provider.company)}
        </Flex>
        <Box minW={0}>
          <Text
            fontWeight="semibold"
            color="neutral.900"
            truncate
            title={provider.company}
          >
            {provider.company}
          </Text>
          <Text fontSize="sm" color="neutral.500" truncate>
            {provider.name}
          </Text>
        </Box>
      </Flex>

      <InfoRow
        label={t("markets.detail.nif")}
        value={display(full?.NIF)}
        isLoading={isLoading}
      />
      <InfoRow
        label={t("markets.detail.nis")}
        value={display(full?.NIS)}
        isLoading={isLoading}
      />
      <InfoRow
        label={t("markets.detail.rc")}
        value={display(full?.commercialRegisterNumber)}
        isLoading={isLoading}
      />
      <InfoRow
        label={t("markets.detail.bank")}
        value={display(full?.bankName)}
        isLoading={isLoading}
      />
      <InfoRow
        label={t("markets.detail.account")}
        value={display(full?.bankAccountNumber)}
        isLoading={isLoading}
      />

      {details.isError && (
        <InlineError
          message={t("markets.detail.supplierError")}
          retryLabel={t("common.retry")}
          onRetry={() => void details.refetch()}
        />
      )}
    </DetailCard>
  );
};

export default MarketSupplierCard;
