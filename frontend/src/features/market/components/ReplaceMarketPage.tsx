import { Box, Flex, Spinner, Text } from "@chakra-ui/react";
import { FiAlertCircle } from "react-icons/fi";
import { useNavigate, useParams } from "react-router-dom";
import Button from "@/shared/components/atoms/button";
import BreadcrumbNavigation from "@/shared/components/molecules/breadcrumbNavigation";
import { toaster } from "@/shared/components/molecules/toast/toaster-instance";
import { useI18n } from "@/shared/i18n/useI18n";
import { isNotFoundError } from "@/shared/utils/apiError";
import {
  useCanManageMarkets,
  useMarketDetail,
  useMarketLot,
  useReplaceMarket,
} from "@/shared/hooks/useMarketQueries";
import { formatMarketDate } from "../market.utils";
import { InfoRow } from "./detail/DetailCard";
import MarketStatusBadge from "./MarketStatusBadge";
import MarketForm from "./form/MarketForm";
import {
  emptyMarketForm,
  toReplaceMarketPayload,
} from "./form/marketForm.types";

const parseId = (value: string | undefined) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : undefined;
};

const Notice = ({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) => (
  <Flex
    direction="column"
    align="center"
    textAlign="center"
    gap={3}
    py={14}
    px={6}
    bg="white"
    border="1px solid"
    borderColor="neutral.200"
    borderRadius="xl"
  >
    <Text fontSize="lg" fontWeight="semibold" color="neutral.900">
      {title}
    </Text>
    <Text fontSize="sm" color="neutral.600" maxW="md">
      {body}
    </Text>
    {action && (
      <Box w="56" mt={2}>
        {action}
      </Box>
    )}
  </Flex>
);

/**
 * "New deal with another provider": creates a separate market on the same lot,
 * linked to the previous one. It is not a renewal and never changes the old deal.
 */
const ReplaceMarketPage = () => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const marketId = parseId(id);
  const canManage = useCanManageMarkets();
  const previousQuery = useMarketDetail(marketId);
  const previous = previousQuery.data;
  const lotQuery = useMarketLot(previous?.lotId);
  const replace = useReplaceMarket();

  const backToPrevious = (
    <Button
      type="button"
      variant="secondary"
      onClick={() => navigate(marketId ? `/markets/${marketId}` : "/markets")}
    >
      {t("markets.replace.backToPrevious")}
    </Button>
  );

  const renderBody = () => {
    if (
      marketId === undefined ||
      (previousQuery.isError && isNotFoundError(previousQuery.error))
    ) {
      return (
        <Notice
          title={t("markets.detail.notFoundTitle")}
          body={t("markets.detail.notFoundBody")}
          action={backToPrevious}
        />
      );
    }

    if (previousQuery.isLoading || (previous && lotQuery.isLoading)) {
      return (
        <Flex justify="center" py={24}>
          <Spinner color="primary.500" size="lg" />
        </Flex>
      );
    }

    if (!previous || !lotQuery.data) {
      return (
        <Notice
          title={t("markets.detail.loadErrorTitle")}
          body={t("common.failedToLoad")}
          action={
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                void previousQuery.refetch();
                void lotQuery.refetch();
              }}
            >
              {t("common.retry")}
            </Button>
          }
        />
      );
    }

    // Role and lifecycle are both checked again by the backend.
    if (!canManage || !previous.lifecycle.canReplace) {
      return (
        <Notice
          title={t("markets.replace.notAllowedTitle")}
          body={t("markets.replace.notAllowedBody")}
          action={backToPrevious}
        />
      );
    }

    return (
      <Box>
        <Flex
          gap={3}
          p={4}
          mb={5}
          bg="secondary.50"
          border="1px solid"
          borderColor="secondary.200"
          borderRadius="xl"
        >
          <Box color="secondary.700" mt={0.5} flexShrink={0}>
            <FiAlertCircle />
          </Box>
          <Box>
            <Text fontSize="sm" fontWeight="semibold" color="secondary.800">
              {t("markets.replace.noticeTitle")}
            </Text>
            <Text fontSize="sm" color="secondary.800" mt={1}>
              {t("markets.replace.noticeBody")}
            </Text>
          </Box>
        </Flex>

        <Box
          mb={5}
          p={4}
          bg="white"
          border="1px solid"
          borderColor="neutral.200"
          borderRadius="xl"
        >
          <Flex align="center" gap={3} mb={2} wrap="wrap">
            <Text fontSize="sm" fontWeight="semibold" color="neutral.900">
              {t("markets.replace.previousDeal")}
            </Text>
            <MarketStatusBadge status={previous.status} />
          </Flex>
          <InfoRow
            label={t("markets.columns.number")}
            value={previous.marketNumber}
          />
          <InfoRow
            label={t("markets.columns.provider")}
            value={previous.provider.company}
          />
          <InfoRow label={t("markets.columns.lot")} value={previous.lot.name} />
          <InfoRow
            label={t("markets.contract.title")}
            value={
              previous.startDate
                ? t("markets.relations.period", {
                    start: formatMarketDate(previous.startDate),
                    end: formatMarketDate(previous.endDate),
                  })
                : t("markets.lifecycle.PERIOD_NOT_SET")
            }
          />
        </Box>

        <MarketForm
          defaultValues={emptyMarketForm(previous.lotId)}
          lockedLot={lotQuery.data}
          excludedProvider={previous.provider}
          submitLabel={t("markets.replace.submit")}
          submittingLabel={t("markets.form.creating")}
          onCancel={() => navigate(`/markets/${previous.id}`)}
          onSubmit={async (values) => {
            const created = await replace.mutateAsync({
              id: previous.id,
              payload: toReplaceMarketPayload(values),
            });
            toaster.create({
              title: t("markets.toast.replacementCreated"),
              description: t("markets.replace.successBody", {
                number: created.marketNumber,
                previous: previous.marketNumber,
              }),
              type: "success",
            });
            navigate(`/markets/${created.id}`);
          }}
        />
      </Box>
    );
  };

  return (
    <Box>
      <BreadcrumbNavigation
        items={[
          { label: t("dashboard"), href: "/" },
          { label: t("markets.title"), href: "/markets" },
          ...(previous
            ? [
                {
                  label: previous.marketNumber,
                  href: `/markets/${previous.id}`,
                },
              ]
            : []),
          { label: t("markets.replace.breadcrumb"), isCurrentPage: true },
        ]}
      />
      <Box mb={6}>
        <Text
          as="h1"
          fontSize={{ base: "2xl", md: "3xl" }}
          fontWeight="bold"
          color="neutral.900"
        >
          {t("markets.replace.title")}
        </Text>
        <Text mt={1} color="neutral.500">
          {t("markets.replace.description")}
        </Text>
      </Box>
      {renderBody()}
    </Box>
  );
};

export default ReplaceMarketPage;
