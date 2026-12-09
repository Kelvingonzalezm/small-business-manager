import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
    deleteProduct,
    getProductById,
    updateProduct,
} from "@/app/lib/products";
import { validateProductInput } from "@/app/lib/product-validation";

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function GET(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const session = await auth();
        const user = session?.user;

        if (!user) {
            return NextResponse.json(
                { error: "Not authenticated." },
                { status: 401 }
            );
        }

        const { id } = await params;

        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
            return NextResponse.json(
                { error: "Invalid product ID." },
                { status: 400 }
            );
        }

        const product = await getProductById(id, user.id);

        if (!product) {
            return NextResponse.json(
                { error: "Product not found." },
                { status: 404 }
            );
        }

        return NextResponse.json({ product });
    } catch (error) {
        console.error("Get product error:", error);

        return NextResponse.json(
            { error: "Failed to retrieve product." },
            { status: 500 }
        );
    }
}

export async function PUT(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const session = await auth();
        const user = session?.user;

        if (!user) {
            return NextResponse.json(
                { error: "Not authenticated." },
                { status: 401 }
            );
        }

        const { id } = await params;

        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
            return NextResponse.json(
                { error: "Invalid product ID." },
                { status: 400 }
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

        const product = await updateProduct(
            id,
            user.id,
            productData
        );

        if (!product) {
            return NextResponse.json(
                { error: "Product not found." },
                { status: 404 }
            );
        }

        return NextResponse.json({ product });
    } catch (error) {
        console.error("Update product error:", error);

        return NextResponse.json(
            { error: "Failed to update product." },
            { status: 500 }
        );
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: RouteContext
) {
    try {
        const session = await auth();
        const user = session?.user;

        if (!user) {
            return NextResponse.json(
                { error: "Not authenticated." },
                { status: 401 }
            );
        }

        const { id } = await params;

        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
            return NextResponse.json(
                { error: "Invalid product ID." },
                { status: 400 }
            );
        }

        const deleted = await deleteProduct(id, user.id);

        if (!deleted) {
            return NextResponse.json(
                { error: "Product not found." },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { message: "Product deleted successfully." }
        );
    } catch (error) {
        console.error("Delete product error:", error);

        return NextResponse.json(
            { error: "Failed to delete product." },
            { status: 500 }
        );
    }
}
