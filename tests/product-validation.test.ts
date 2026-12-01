import assert from "node:assert/strict";
import test from "node:test";
import { validateProductInput } from "../app/lib/product-validation.ts";

test("accepts valid product data", () => {
    assert.deepEqual(
        validateProductInput({
            name: " Laptop ",
            description: " Business laptop ",
            price: "1200.50",
            quantity: 10,
            supplierId: "supplier-123",
        }),
        {
            name: "Laptop",
            description: "Business laptop",
            price: "1200.50",
            quantity: 10,
            supplierId: "supplier-123",
        }
    );
});

test("accepts optional description and supplier", () => {
    assert.deepEqual(
        validateProductInput({
            name: "Keyboard",
            price: 25,
            quantity: 5,
        }),
        {
            name: "Keyboard",
            description: null,
            price: "25",
            quantity: 5,
            supplierId: null,
        }
    );
});

test("rejects an empty product name", () => {
    assert.equal(
        validateProductInput({
            name: "   ",
            price: "10",
            quantity: 1,
        }),
        null
    );
});

test("rejects product names longer than 150 characters", () => {
    assert.equal(
        validateProductInput({
            name: "A".repeat(151),
            price: "10",
            quantity: 1,
        }),
        null
    );
});

test("rejects invalid prices", () => {
    const invalidPrices = [
        "-10",
        "10.999",
        "10.00.50",
        "abc",
        "100000000",
    ];

    for (const price of invalidPrices) {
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

test("rejects negative, decimal, and unsafe quantities", () => {
    const invalidQuantities = [
        -1,
        1.5,
        Number.MAX_SAFE_INTEGER + 1,
        2147483648,
    ];

    for (const quantity of invalidQuantities) {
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

test("rejects invalid descriptions and supplier IDs", () => {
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

test("rejects null, arrays, and primitive input", () => {
    assert.equal(validateProductInput(null), null);
    assert.equal(validateProductInput([]), null);
    assert.equal(validateProductInput("Product"), null);
});