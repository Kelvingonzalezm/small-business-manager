import Link from "next/link";
import { redirect } from "next/navigation";
import ProductsManager from "@/app/components/products/ProductsManager";
import PageContainer from "@/app/components/shared/PageContainer";
import PageHeading from "@/app/components/shared/PageHeading";
import SiteFooter from "@/app/components/shared/SiteFooter";
import SiteHeader from "@/app/components/shared/SiteHeader";
import { getCurrentUser } from "@/app/lib/auth";

export default async function ProductsPage() {
    const user = await getCurrentUser();

    if (!user) {
        redirect("/login");
    }

    return (
        <div className="min-h-screen bg-[#F7F8FA] text-[#344054]">
            <SiteHeader subtitle="Product management">
                <Link
                    href="/"
                    className="text-sm font-medium text-slate-700 hover:text-teal-800"
                >
                    Dashboard
                </Link>
                <span className="text-sm text-slate-700">{user.name}</span>
            </SiteHeader>

            <PageContainer>
                <div className="mb-8">
                    <PageHeading
                        eyebrow="Your workspace"
                        title="Product management"
                        description="Create, view, update, and manage the products saved to your account."
                    />
                </div>

                <ProductsManager />
            </PageContainer>

            <SiteFooter
                userName={user.name}
                description="Private product catalog"
            />
        </div>
    );
}
