import assert from "node:assert/strict";
import test from "node:test";
import { validateProductInput } from "../app/lib/product-validation.ts";

test("accepts valid product data", () => {
    const result = validateProductInput({
        name: "  Notebook  ",
        description: "  Office notebook  ",
        price: "25.50",
        quantity: 10,
        supplierId: "supplier-123",
    });

    assert.deepEqual(result, {
        name: "Notebook",
        description: "Office notebook",
        price: "25.50",
        quantity: 10,
        supplierId: "supplier-123",
    });
});

test("accepts a valid product without optional fields", () => {
    const result = validateProductInput({
        name: "Pencil",
        price: 2,
        quantity: 5,
    });

    assert.deepEqual(result, {
        name: "Pencil",
        description: null,
        price: "2",
        quantity: 5,
        supplierId: null,
    });
});

test("rejects an empty or whitespace-only name", () => {
    assert.equal(
        validateProductInput({
            name: "   ",
            price: "10",
            quantity: 1,
        }),
        null
    );
});

test("rejects a name longer than 150 characters", () => {
    assert.equal(
        validateProductInput({
            name: "A".repeat(151),
            price: "10",
            quantity: 1,
        }),
        null
    );
});

test("accepts prices with up to two decimal places", () => {
    for (const price of ["10", "10.5", "10.50", "99999999.99"]) {
        assert.notEqual(
            validateProductInput({
                name: "Product",
                price,
                quantity: 1,
            }),
            null
        );
    }
});

test("rejects invalid prices", () => {
    for (const price of ["", "-10", "10.999", "100000000", "abc"]) {
        assert.equal(
            validateProductInput({
                name: "Product",
                price,
                quantity: 1,
            }),
            null
        );
    }
});

test("rejects negative, decimal, unsafe, and excessive quantities", () => {
    for (const quantity of [
        -1,
        1.5,
        Number.MAX_SAFE_INTEGER + 1,
        2147483648,
    ]) {
        assert.equal(
            validateProductInput({
                name: "Product",
                price: "10",
                quantity,
            }),
            null
        );
    }
});

test("accepts the maximum allowed quantity", () => {
    assert.notEqual(
        validateProductInput({
            name: "Product",
            price: "10",
            quantity: 2147483647,
        }),
        null
    );
});

test("rejects invalid description and supplier types", () => {
    assert.equal(
        validateProductInput({
            name: "Product",
            price: "10",
            quantity: 1,
            description: 123,
        }),
        null
    );

    assert.equal(
        validateProductInput({
            name: "Product",
            price: "10",
            quantity: 1,
            supplierId: 123,
        }),
        null
    );
});

test("converts empty optional fields to null", () => {
    const result = validateProductInput({
        name: "Product",
        price: "10",
        quantity: 1,
        description: "   ",
        supplierId: "   ",
    });

    assert.equal(result?.description, null);
    assert.equal(result?.supplierId, null);
});
