import { Flex, Text } from "@chakra-ui/react";
import { FiFileText, FiInfo } from "react-icons/fi";
import { useI18n } from "@/shared/i18n/useI18n";
import { DetailCard } from "./DetailCard";

type Props = {
  count: number;
};

/**
 * The backend has no invoice endpoint yet, so only the count that comes
 * with the market is shown: no rows, amounts or "add invoice" action.
 */
const MarketInvoicesCard = ({ count }: Props) => {
  const { t } = useI18n();

  return (
    <DetailCard title={t("markets.detail.invoices")}>
      <Flex align="center" gap={4}>
        <Flex
          w="12"
          h="12"
          flexShrink={0}
          align="center"
          justify="center"
          bg="primary.50"
          color="primary.700"
          borderRadius="lg"
          fontSize="xl"
          aria-hidden
        >
          <FiFileText />
        </Flex>
        <Text fontSize="sm" color="neutral.600">
          <Text
            as="span"
            fontSize="2xl"
            fontWeight="bold"
            color="neutral.900"
            me={2}
          >
            {count}
          </Text>
          {t("markets.detail.invoiceCount", { count })}
        </Text>
      </Flex>

      <Flex
        mt={4}
        px={3}
        py={2.5}
        gap={2}
        align="flex-start"
        bg="neutral.50"
        border="1px solid"
        borderColor="neutral.200"
        borderRadius="md"
      >
        <Flex color="neutral.500" mt={0.5} flexShrink={0}>
          <FiInfo />
        </Flex>
        <Text fontSize="xs" color="neutral.600">
          {t("markets.detail.invoicesUnavailable")}
        </Text>
      </Flex>
    </DetailCard>
  );
};

export default MarketInvoicesCard;
