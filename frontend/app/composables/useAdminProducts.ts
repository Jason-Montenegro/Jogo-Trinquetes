import type { AdminProduct, AdminProductInput } from "~/data/adminProducts";

const PAGE_SIZE = 100; // the backend maximum

// Shared between the list, detail and form. Filled by loadAdminProducts().
export function useAdminProducts() {
  return useState<AdminProduct[]>("admin-products", () => []);
}

// Fetches every product, active or not; the list filters and pages locally.
export function useAdminProductsLoader() {
  const api = useApi();
  const products = useAdminProducts();

  return async function load() {
    const all: AdminProduct[] = [];
    let page = 1;
    while (true) {
      const res = await api<ApiPage<ApiProduct>>("/admin/products", {
        query: { status: "all", pageSize: PAGE_SIZE, page },
      });
      all.push(...res.items.map(fromApiProduct));
      if (page >= res.totalPages) break;
      page++;
    }
    products.value = all;
    return all;
  };
}

export function useAdminProductActions() {
  const api = useApi();
  const products = useAdminProducts();

  const replace = (product: AdminProduct) => {
    const index = products.value.findIndex((p) => p.id === product.id);
    if (index === -1) products.value.push(product);
    else products.value[index] = product;
  };

  const fetchOne = async (id: string) => {
    const product = fromApiProduct(
      await api<ApiProduct>(`/admin/products/${id}`),
    );
    replace(product);
    return product;
  };

  // `newFiles` maps the blob: preview urls in input.images to their files.
  async function uploadImages(
    id: string,
    input: AdminProductInput,
    newFiles: Map<string, File>,
    keptUrls: string[],
  ) {
    const wanted = input.images ?? [];
    const principal = wanted[0];
    for (const url of wanted) {
      const file = newFiles.get(url);
      if (!file) continue;
      const body = new FormData();
      body.append("image", file);
      body.append("isPrimary", String(url === principal));
      await api(`/admin/products/${id}/images`, { method: "POST", body });
    }
    for (const url of keptUrls) {
      if (wanted.includes(url)) continue;
      await api(`/admin/products/${id}/images/${imageIdFromUrl(url)}`, {
        method: "DELETE",
      });
    }
  }

  async function create(input: AdminProductInput, files: Map<string, File>) {
    const created = await api<ApiProduct>("/admin/products", {
      method: "POST",
      body: toApiBody(input, true),
    });
    await uploadImages(created.internalCode, input, files, []);
    return fetchOne(created.internalCode);
  }

  async function update(
    id: string,
    input: AdminProductInput,
    files: Map<string, File>,
    currentUrls: string[],
  ) {
    await api(`/admin/products/${id}`, {
      method: "PUT",
      body: toApiBody(input, false),
    });
    await uploadImages(id, input, files, currentUrls);
    return fetchOne(id);
  }

  // permanent removal: the backend refuses products that have orders (409 PRODUCT_HAS_ORDERS)
  async function removePermanently(id: string) {
    await api(`/admin/products/${id}/permanent`, { method: "DELETE" });
    products.value = products.value.filter((p) => p.id !== id);
  }

  async function setActive(id: string, active: boolean) {
    if (active)
      await api(`/admin/products/${id}`, { method: "PUT", body: { active } });
    else await api(`/admin/products/${id}`, { method: "DELETE" });
    return fetchOne(id);
  }

  async function recordStock(id: string, body: ApiStockUpdateBody) {
    const res = await api<ApiStockUpdateResponse>(
      `/admin/products/${id}/stock`,
      { method: "POST", body },
    );
    const product = products.value.find((p) => p.id === id);
    if (product) replace({ ...product, stock: res.availableQuantity });
    return res;
  }

  return {
    fetchOne,
    create,
    update,
    recordStock,
    removePermanently,
    deactivate: (id: string) => setActive(id, false),
    reactivate: (id: string) => setActive(id, true),
  };
}
