import Link from "next/link";
import { redirect } from "next/navigation";
import SuppliersManager from "@/app/components/suppliers/SuppliersManager";
import PageContainer from "@/app/components/shared/PageContainer";
import PageHeading from "@/app/components/shared/PageHeading";
import SiteFooter from "@/app/components/shared/SiteFooter";
import SiteHeader from "@/app/components/shared/SiteHeader";
import { auth } from "@/auth";

export default async function SuppliersPage() {
    const session = await auth();
    const user = session?.user;

    if (!user) {
        redirect("/login");
    }

    return (
        <div className="min-h-screen bg-[#F7F8FA] text-[#344054]">
            <SiteHeader subtitle="Supplier management">
                <Link
                    href="/"
                    className="text-sm font-medium text-slate-700 hover:text-teal-800"
                >
                    Dashboard
                </Link>
                <span className="text-sm text-slate-700">{user.name || "User"}</span>
            </SiteHeader>

            <PageContainer>
                <div className="mb-8">
                    <PageHeading
                        eyebrow="Your workspace"
                        title="Supplier management"
                        description="Create, view, update, and manage the suppliers saved to your account."
                    />
                </div>

                <SuppliersManager />
            </PageContainer>

            <SiteFooter
                userName={user.name || "User"}
                description="Private supplier list"
            />
        </div>
    );
}
