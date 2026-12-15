/**
 * Hook của tính năng shop.
 * Luồng: ShopScreen -> useShop (file này) -> shop-service -> apiRequest.
 * Giữ query catalogue và giỏ hàng (giỏ trên server là nguồn sự thật), lọc tag, tìm kiếm,
 * sheet sản phẩm, sheet giỏ hàng và toast. Không xử lý đặt hàng và thanh toán ở đây.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { MAX_LINE_QUANTITY, SHOP_TAGS } from '../data/shop-content';
import { defaultVariantId, filterProducts } from '../data/shop-selectors';
import {
  getCartApi,
  listProductsApi,
  setCartItemApi,
} from '../services/shop-service';
import type {
  ICart,
  IProduct,
  IProductVariant,
  TShopTagFilter,
} from '../types/shop.types';
import { toShopError } from './shop-error-message';

// Thời gian hiện toast và thời gian cache catalogue còn được coi là mới
const TOAST_MS = 2400;
const PRODUCTS_STALE_MS = 60_000;

/** Query key của catalogue sản phẩm và giỏ hàng. */
export const shopQueryKeys = {
  products: ['shop', 'products'] as const,
  cart: ['shop', 'cart'] as const,
};

/** Trạng thái sheet chọn biến thể: sản phẩm, biến thể đang chọn, số lượng và thành tiền. */
export interface IProductSheetState {
  readonly product: IProduct;
  readonly variant: IProductVariant | null;
  readonly quantity: number;
  readonly total: number;
}

export interface IUseShopResult {
  readonly tags: typeof SHOP_TAGS;
  readonly tag: TShopTagFilter;
  readonly selectTag: (tag: TShopTagFilter) => void;
  readonly query: string;
  readonly setQuery: (value: string) => void;
  readonly clearQuery: () => void;
  readonly products: readonly IProduct[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly reload: () => void;
  readonly openProduct: (product: IProduct) => void;
  readonly quickAdd: (product: IProduct) => void;
  readonly sheet: IProductSheetState | null;
  readonly closeSheet: () => void;
  readonly selectVariant: (variantId: number) => void;
  readonly changeQuantity: (delta: number) => void;
  readonly addFromSheet: () => void;
  readonly cart: ICart | null;
  readonly cartCount: number;
  readonly cartOpen: boolean;
  readonly openCart: () => void;
  readonly closeCart: () => void;
  readonly changeCartLine: (variantId: number, delta: number) => void;
  readonly isCartUpdating: boolean;
  readonly toast: string | null;
}

/** State catalogue và giỏ hàng server cho màn shop; timer được xoá khi unmount. */
export function useShop(): IUseShopResult {
  const queryClient = useQueryClient();
  // State giao diện cục bộ: tag lọc, từ khoá, sheet sản phẩm, sheet giỏ và toast
  const [tag, setTag] = useState<TShopTagFilter>('ALL');
  const [query, setQuery] = useState('');
  const [sheetProduct, setSheetProduct] = useState<IProduct | null>(null);
  const [sheetVariantId, setSheetVariantId] = useState<number | null>(null);
  const [sheetQuantity, setSheetQuantity] = useState(1);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Xoá timer toast khi unmount
  useEffect(
    () => () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    },
    [],
  );

  // Hiện toast và tự tắt sau TOAST_MS; toast mới thay toast cũ
  const showToast = useCallback((message: string) => {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  // Query catalogue và giỏ hàng từ server
  const catalogue = useQuery({
    queryKey: shopQueryKeys.products,
    queryFn: ({ signal }) => listProductsApi({ signal }),
    staleTime: PRODUCTS_STALE_MS,
  });
  const cartQuery = useQuery({
    queryKey: shopQueryKeys.cart,
    queryFn: ({ signal }) => getCartApi({ signal }),
  });
  const cart = cartQuery.data ?? null;

  // Mutation đặt số lượng tuyệt đối cho một biến thể; thành công thì ghi giỏ trả về vào cache
  const cartMutation = useMutation<
    ICart,
    Error,
    { variantId: number; quantity: number; added?: boolean }
  >({
    mutationFn: async ({ variantId, quantity }) => {
      try {
        return await setCartItemApi(variantId, quantity);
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

  // Danh sách sản phẩm sau khi lọc theo tag và từ khoá
  const products = useMemo(
    () => filterProducts(catalogue.data?.items ?? [], tag, query),
    [catalogue.data, tag, query],
  );

  // Số lượng hiện có trong giỏ của một biến thể; addVariant cộng dồn và chặn ở giới hạn dòng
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

  // Mở sheet sản phẩm với biến thể mặc định và số lượng 1
  const openProduct = useCallback((product: IProduct) => {
    setSheetProduct(product);
    setSheetVariantId(defaultVariantId(product));
    setSheetQuantity(1);
  }, []);

  // Chỉ có một biến thể mua được thì khỏi chọn, thêm thẳng; còn lại mở sheet
  const quickAdd = useCallback(
    (product: IProduct) => {
      const buyable = product.variants.filter(v => v.inStock);
      if (product.variants.length === 1 && buyable.length === 1) {
        addVariant(buyable[0].id, 1);
        return;
      }
      openProduct(product);
    },
    [addVariant, openProduct],
  );

  // Biến thể đang chọn trong sheet; thêm vào giỏ từ sheet rồi đóng sheet
  const sheetVariant =
    sheetProduct?.variants.find(v => v.id === sheetVariantId) ?? null;

  const addFromSheet = useCallback(() => {
    if (!sheetVariant?.inStock) {
      return;
    }
    addVariant(sheetVariant.id, sheetQuantity);
    setSheetProduct(null);
  }, [addVariant, sheetQuantity, sheetVariant]);

  // Đổi biến thể thì đặt lại số lượng về 1
  const selectVariant = useCallback((variantId: number) => {
    setSheetVariantId(variantId);
    setSheetQuantity(1);
  }, []);

  // Đổi số lượng trong sheet, kẹp trong khoảng 1..min(giới hạn dòng, tồn kho)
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

  // Tăng/giảm số lượng một dòng trong giỏ; về 0 là xoá dòng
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

  // Trạng thái sheet suy ra từ sản phẩm, biến thể và số lượng đang chọn
  const sheet = useMemo<IProductSheetState | null>(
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
    // Chỉ đếm dòng còn hàng vào số trên badge giỏ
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
