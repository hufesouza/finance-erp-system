"use client";

import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    // Hide sidebar on these routes
    const isAuthPage = ["/login", "/register", "/forgot-password", "/reset-password"].some(path => pathname?.startsWith(path));

    if (isAuthPage) {
        return <main className="h-full">{children}</main>;
    }

    return (
        <div className="h-full relative">
            <div className="hidden h-full md:flex md:w-72 md:flex-col md:fixed md:inset-y-0 z-[80] bg-gray-900">
                <Sidebar />
            </div>
            <main className="md:pl-72">
                {children}
            </main>
        </div>
    );
}
