/**
 * Shop feature, hook layer.
 * Flow: ShopScreen -> useShop (this file) -> shop-service -> apiRequest.
 * Owns the catalogue and cart queries (the server cart is the source of truth), tag filter,
 * search, product sheet, cart sheet and toast. Not here: ordering and payment.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { MAX_LINE_QUANTITY, SHOP_TAGS } from '../data/shop-content';
import { defaultVariantId, filterProducts } from '../data/shop-selectors';
import { getCart, listProducts, setCartItem } from '../services/shop-service';
import type {
  Cart,
  Product,
  ProductVariant,
  ShopTagFilter,
} from '../types/shop.types';
import { toShopError } from './shop-error-message';

const TOAST_MS = 2400;
const PRODUCTS_STALE_MS = 60_000;

export const shopQueryKeys = {
  products: ['shop', 'products'] as const,
  cart: ['shop', 'cart'] as const,
};

export interface ProductSheetState {
  readonly product: Product;
  readonly variant: ProductVariant | null;
  readonly quantity: number;
  readonly total: number;
}

export interface UseShopResult {
  readonly tags: typeof SHOP_TAGS;
  readonly tag: ShopTagFilter;
  readonly selectTag: (tag: ShopTagFilter) => void;
  readonly query: string;
  readonly setQuery: (value: string) => void;
  readonly clearQuery: () => void;
  readonly products: readonly Product[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly reload: () => void;
  readonly openProduct: (product: Product) => void;
  readonly quickAdd: (product: Product) => void;
  readonly sheet: ProductSheetState | null;
  readonly closeSheet: () => void;
  readonly selectVariant: (variantId: number) => void;
  readonly changeQuantity: (delta: number) => void;
  readonly addFromSheet: () => void;
  readonly cart: Cart | null;
  readonly cartCount: number;
  readonly cartOpen: boolean;
  readonly openCart: () => void;
  readonly closeCart: () => void;
  readonly changeCartLine: (variantId: number, delta: number) => void;
  readonly isCartUpdating: boolean;
  readonly toast: string | null;
}

/** Catalogue + server cart state for the shop screen. Timers are cleared on unmount. */
export function useShop(): UseShopResult {
  const queryClient = useQueryClient();
  const [tag, setTag] = useState<ShopTagFilter>('ALL');
  const [query, setQuery] = useState('');
  const [sheetProduct, setSheetProduct] = useState<Product | null>(null);
  const [sheetVariantId, setSheetVariantId] = useState<number | null>(null);
  const [sheetQuantity, setSheetQuantity] = useState(1);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    },
    [],
  );

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const catalogue = useQuery({
    queryKey: shopQueryKeys.products,
    queryFn: ({ signal }) => listProducts({ signal }),
    staleTime: PRODUCTS_STALE_MS,
  });
  const cartQuery = useQuery({
    queryKey: shopQueryKeys.cart,
    queryFn: ({ signal }) => getCart({ signal }),
  });
  const cart = cartQuery.data ?? null;

  const cartMutation = useMutation<
    Cart,
    Error,
    { variantId: number; quantity: number; added?: boolean }
  >({
    mutationFn: async ({ variantId, quantity }) => {
      try {
        return await setCartItem(variantId, quantity);
      } catch (error) {
        throw toShopError(error);
      }
    },
    onSuccess: (next, { added }) => {
      queryClient.setQueryData(shopQueryKeys.cart, next);
      if (added) {
        showToast('Đã thêm vào giỏ hàng');
      }
    },
    onError: error => showToast(error.message),
  });
  const { mutate: mutateCart } = cartMutation;

  const products = useMemo(
    () => filterProducts(catalogue.data?.items ?? [], tag, query),
    [catalogue.data, tag, query],
  );

  const quantityInCart = useCallback(
    (variantId: number) =>
      cart?.lines.find(line => line.variantId === variantId)?.quantity ?? 0,
    [cart],
  );

  const addVariant = useCallback(
    (variantId: number, quantity: number) =>
      mutateCart({
        variantId,
        quantity: Math.min(
          MAX_LINE_QUANTITY,
          quantityInCart(variantId) + quantity,
        ),
        added: true,
      }),
    [mutateCart, quantityInCart],
  );

  const openProduct = useCallback((product: Product) => {
    setSheetProduct(product);
    setSheetVariantId(defaultVariantId(product));
    setSheetQuantity(1);
  }, []);

  // One buyable variant needs no choice; anything else opens the sheet.
  const quickAdd = useCallback(
    (product: Product) => {
      const buyable = product.variants.filter(v => v.inStock);
      if (product.variants.length === 1 && buyable.length === 1) {
        addVariant(buyable[0].id, 1);
        return;
      }
      openProduct(product);
    },
    [addVariant, openProduct],
  );

  const sheetVariant =
    sheetProduct?.variants.find(v => v.id === sheetVariantId) ?? null;

  const addFromSheet = useCallback(() => {
    if (!sheetVariant?.inStock) {
      return;
    }
    addVariant(sheetVariant.id, sheetQuantity);
    setSheetProduct(null);
  }, [addVariant, sheetQuantity, sheetVariant]);

  const selectVariant = useCallback((variantId: number) => {
    setSheetVariantId(variantId);
    setSheetQuantity(1);
  }, []);

  const changeQuantity = useCallback(
    (delta: number) =>
      setSheetQuantity(value =>
        Math.min(
          Math.min(MAX_LINE_QUANTITY, sheetVariant?.stock ?? 1),
          Math.max(1, value + delta),
        ),
      ),
    [sheetVariant],
  );

  const changeCartLine = useCallback(
    (variantId: number, delta: number) =>
      mutateCart({
        variantId,
        quantity: Math.max(
          0,
          Math.min(MAX_LINE_QUANTITY, quantityInCart(variantId) + delta),
        ),
      }),
    [mutateCart, quantityInCart],
  );

  const sheet = useMemo<ProductSheetState | null>(
    () =>
      sheetProduct
        ? {
            product: sheetProduct,
            variant: sheetVariant,
            quantity: sheetQuantity,
            total: (sheetVariant?.price ?? sheetProduct.price) * sheetQuantity,
          }
        : null,
    [sheetProduct, sheetQuantity, sheetVariant],
  );

  return {
    tags: SHOP_TAGS,
    tag,
    selectTag: setTag,
    query,
    setQuery,
    clearQuery: () => setQuery(''),
    products,
    isLoading: catalogue.isPending,
    isError: catalogue.isError,
    reload: () => {
      catalogue.refetch();
    },
    openProduct,
    quickAdd,
    sheet,
    closeSheet: () => setSheetProduct(null),
    selectVariant,
    changeQuantity,
    addFromSheet,
    cart,
    cartCount:
      cart?.lines.reduce(
        (sum, line) => (line.available ? sum + line.quantity : sum),
        0,
      ) ?? 0,
    cartOpen,
    openCart: () => setCartOpen(true),
    closeCart: () => setCartOpen(false),
    changeCartLine,
    isCartUpdating: cartMutation.isPending,
    toast,
  };
}
