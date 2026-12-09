import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
    createProduct,
    getProducts,
} from "@/app/lib/products";
import { validateProductInput } from "@/app/lib/product-validation";

export async function GET() {
    try {
        const session = await auth();
        const user = session?.user;

        if (!user) {
            return NextResponse.json(
                { error: "Not authenticated." },
                { status: 401 }
            );
        }

        const products = await getProducts(user.id);

        return NextResponse.json({ products });
    } catch (error) {
        console.error("Get products error:", error);

        return NextResponse.json(
            { error: "Failed to retrieve products." },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await auth();
        const user = session?.user;

        if (!user) {
            return NextResponse.json(
                { error: "Not authenticated." },
                { status: 401 }
            );
        }

        const body: unknown = await request.json();

        if (
            typeof body !== "object" ||
            body === null ||
            Array.isArray(body)
        ) {
            return NextResponse.json(
                { error: "Invalid product data." },
                { status: 400 }
            );
        }

        const productData = validateProductInput(
            body as Record<string, unknown>
        );

        if (!productData) {
            return NextResponse.json(
                { error: "Please provide valid product data." },
                { status: 400 }
            );
        }

        const product = await createProduct(user.id, productData);

        return NextResponse.json(
            { product },
            { status: 201 }
        );
    } catch (error) {
        console.error("Create product error:", error);

        return NextResponse.json(
            { error: "Failed to create product." },
            { status: 500 }
        );
    }
}
