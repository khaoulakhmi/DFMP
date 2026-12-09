import { lotApi } from "@/api/lot.api";
import Badge from "@/shared/components/atoms/badge";
import Button from "@/shared/components/atoms/button";
import Modal from "@/shared/components/molecules/modal";
import { toaster } from "@/shared/components/molecules/toast/toaster-instance";
import { useCanManageProcurement } from "@/shared/hooks/usePermissions";
import type { Lot, LotItem } from "@/shared/types/lot.types";
import { Box, Flex, HStack, Text, VStack } from "@chakra-ui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  FiChevronRight,
  FiEdit2,
  FiPackage,
  FiPlus,
  FiShoppingCart,
  FiTrash2,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import AddExistingProductModal from "./Addexistingproductmodal";
import EditLotItemModal from "./EditLotItemModal";
import { DetailSection } from "./lot-detail.components";
import { formatMoney, tvaLabels, tvaRate } from "./lot-detail.types";

type RowProps = {
  item: LotItem;
  canManage: boolean;
  onEdit: () => void;
  onRemove: () => void;
};

const LotItemRow = ({ item, canManage, onEdit, onRemove }: RowProps) => {
  const navigate = useNavigate();
  const { product } = item;
  const estimate =
    item.evaluationPrice === null ? null : Number(item.evaluationPrice);

  return (
    <Flex
      align={{ base: "stretch", sm: "center" }}
      direction={{ base: "column", sm: "row" }}
      gap={3}
      bg="white"
      border="1px solid"
      borderColor="neutral.200"
      borderRadius="lg"
      px={4}
      py={3}
      minH="16"
    >
      <Flex
        w="9"
        h="9"
        align="center"
        justify="center"
        bg="success.50"
        color="success.700"
        borderRadius="md"
        flexShrink={0}
      >
        <FiPackage />
      </Flex>
      <Box minW="0" flex="1">
        <HStack gap={2} wrap="wrap">
          <Text fontSize="sm" fontWeight="bold" color="neutral.900">
            {product.name}
          </Text>
          <Badge
            label={tvaLabels[product.tva]}
            variant="neutral"
            tone="subtle"
            size="sm"
          />
        </HStack>
        <Text fontSize="xs" color="neutral.700" mt={1}>
          {product.unit} - Qte: {item.quantityMin} - {item.quantityMax}
        </Text>
      </Box>
      <Box textAlign={{ base: "left", sm: "right" }} flexShrink={0}>
        {estimate === null ? (
          <Text fontSize="xs" color="neutral.500">
            Pas d'estimation
          </Text>
        ) : (
          <>
            <Text fontSize="sm" fontWeight="bold" color="neutral.900">
              {formatMoney(estimate)}
            </Text>
            <Text fontSize="xs" color="neutral.700">
              {formatMoney(estimate * (1 + tvaRate(product.tva)))} TTC
            </Text>
          </>
        )}
      </Box>
      <HStack gap={1} flexShrink={0}>
        {canManage && (
          <>
            <Box w="10">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Modifier ${product.name}`}
                title="Modifier les quantités"
                onClick={onEdit}
              >
                <FiEdit2 />
              </Button>
            </Box>
            <Box w="10">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Retirer ${product.name}`}
                title="Retirer du lot"
                onClick={onRemove}
              >
                <FiTrash2 />
              </Button>
            </Box>
          </>
        )}
        <Box w="10">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Voir ${product.name}`}
            title={`Voir ${product.name}`}
            onClick={() => navigate(`/products/${product.id}`)}
          >
            <FiChevronRight />
          </Button>
        </Box>
      </HStack>
    </Flex>
  );
};

type Props = {
  lot: Lot;
  items: LotItem[];
};

const ProductsSection = ({ lot, items }: Props) => {
  const queryClient = useQueryClient();
  const canManage = useCanManageProcurement();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<LotItem | null>(null);
  const [removing, setRemoving] = useState<LotItem | null>(null);

  const removeMutation = useMutation({
    mutationFn: (item: LotItem) => lotApi.removeItem(lot.id, item.id),
    onSuccess: (_, item) => {
      queryClient.invalidateQueries({ queryKey: ["lots"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["designations"] });
      toaster.create({
        title: "Produit retiré",
        description: `${item.product.name} a été retiré du lot.`,
        type: "success",
      });
      setRemoving(null);
    },
    onError: () => {
      toaster.create({
        title: "Erreur",
        description: "Impossible de retirer le produit.",
        type: "error",
      });
    },
  });

  const addButton = (label: string) => (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={() => setAddOpen(true)}
    >
      <HStack justify="center" gap={1}>
        <FiPlus />
        <Text>{label}</Text>
      </HStack>
    </Button>
  );

  return (
    <>
      <DetailSection
        title={`Produits (${items.length})`}
        icon={<FiShoppingCart />}
        action={canManage && addButton("Nouveau")}
      >
        {items.length === 0 ? (
          <Flex
            bg="white"
            border="1px solid"
            borderColor="neutral.200"
            borderRadius="lg"
            h="24"
            align="center"
            justify="center"
            direction="column"
            gap={2}
          >
            <Text fontSize="sm" color="neutral.500">
              Aucun produit dans ce lot.
            </Text>
            {canManage && addButton("Ajouter un produit")}
          </Flex>
        ) : (
          <VStack align="stretch" gap={2}>
            {items.map((item) => (
              <LotItemRow
                key={item.id}
                item={item}
                canManage={canManage}
                onEdit={() => setEditing(item)}
                onRemove={() => setRemoving(item)}
              />
            ))}
          </VStack>
        )}
      </DetailSection>

      {canManage && (
        <>
          <AddExistingProductModal
            open={addOpen}
            onClose={() => setAddOpen(false)}
            lotId={lot.id}
          />
          {editing && (
            <EditLotItemModal
              key={editing.id}
              lotId={lot.id}
              item={editing}
              onClose={() => setEditing(null)}
            />
          )}
          <Modal
            open={removing !== null}
            onClose={() => {
              if (!removeMutation.isPending) setRemoving(null);
            }}
            title="Retirer le produit"
            description="Le produit reste dans le catalogue ; seule cette ligne est supprimée."
            confirmLabel="Retirer"
            confirmVariant="danger"
            isConfirmLoading={removeMutation.isPending}
            onConfirm={() => {
              if (removing) removeMutation.mutate(removing);
            }}
          >
            <Text fontSize="sm" color="neutral.700">
              Retirer {removing?.product.name} de ce lot ?
            </Text>
          </Modal>
        </>
      )}
    </>
  );
};

export default ProductsSection;
