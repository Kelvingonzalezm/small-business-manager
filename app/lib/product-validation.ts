import type { ProductInput } from "@/app/lib/products";

export function validateProductInput(
    body: unknown
): ProductInput | null {
    if (
        typeof body !== "object" ||
        body === null ||
        Array.isArray(body)
    ) {
        return null;
    }

    const data = body as Record<string, unknown>;

    const name =
        typeof data.name === "string" ? data.name.trim() : "";

    const description =
        typeof data.description === "string"
            ? data.description.trim() || null
            : null;

    const price =
        typeof data.price === "string" ||
        typeof data.price === "number"
            ? String(data.price).trim()
            : "";

    const quantity = data.quantity;

    const supplierId =
        typeof data.supplierId === "string" &&
        data.supplierId.trim() !== ""
            ? data.supplierId.trim()
            : null;

    const validPrice =
        /^\d+(\.\d{1,2})?$/.test(price) &&
        Number(price) <= 99999999.99;

    if (
        !name ||
        name.length > 150 ||
        !validPrice ||
        typeof quantity !== "number" ||
        !Number.isSafeInteger(quantity) ||
        quantity < 0 ||
        quantity > 2147483647 ||
        (data.description !== undefined &&
            data.description !== null &&
            typeof data.description !== "string") ||
        (data.supplierId !== undefined &&
            data.supplierId !== null &&
            typeof data.supplierId !== "string")
    ) {
        return null;
    }

    return {
        name,
        description,
        price,
        quantity,
        supplierId,
    };
}