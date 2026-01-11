"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
    LayoutDashboard,
    PieChart,
    CreditCard,
    TrendingUp,
    Scale,
    Bot,
    Settings,
    FileText,
    Wallet
} from "lucide-react"

const routes = [
    {
        label: "Dashboard",
        icon: LayoutDashboard,
        href: "/",
        color: "text-sky-500",
    },
    {
        label: "DRE Pessoal",
        icon: PieChart,
        href: "/dre",
        color: "text-violet-500",
    },
    {
        label: "Cartões & Dívidas",
        icon: CreditCard,
        href: "/liabilities",
        color: "text-pink-700",
    },
    {
        label: "Assets & Investments",
        icon: TrendingUp,
        href: "/assets",
        color: "text-emerald-500",
    },
    {
        label: "Balanço Patrimonial",
        icon: Scale,
        href: "/balance-sheet",
        color: "text-orange-700",
    },
    {
        label: "AI Advisor",
        icon: Bot,
        href: "/advisor",
        color: "text-green-700",
    },
    {
        label: "Transactions",
        icon: FileText,
        href: "/transactions",
        color: "text-blue-600",
    },
    {
        label: "Accounts",
        icon: Wallet,
        href: "/accounts",
        color: "text-purple-600",
    },
]

export function Sidebar() {
    const pathname = usePathname()

    return (
        <div className="space-y-4 py-4 flex flex-col h-full bg-[#111827] text-white">
            <div className="px-3 py-2 flex-1">
                <Link href="/" className="flex items-center pl-3 mb-14">
                    <div className="relative w-8 h-8 mr-4">
                        {/* Logo placeholder */}
                        <div className="bg-gradient-to-tr from-blue-500 to-purple-500 w-full h-full rounded-full" />
                    </div>
                    <h1 className="text-2xl font-bold">FinanElite</h1>
                </Link>
                <div className="space-y-1">
                    {routes.map((route) => (
                        <Link
                            key={route.href}
                            href={route.href}
                            className={cn(
                                "text-sm group flex p-3 w-full justify-start font-medium cursor-pointer hover:text-white hover:bg-white/10 rounded-lg transition",
                                pathname === route.href ? "text-white bg-white/10" : "text-zinc-400"
                            )}
                        >
                            <div className="flex items-center flex-1">
                                <route.icon className={cn("h-5 w-5 mr-3", route.color)} />
                                {route.label}
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
            <div className="px-3 py-2">
                <div className="text-xs text-zinc-500 px-3 uppercase font-bold mb-2">Settings</div>
                <Link
                    href="/settings"
                    className="text-sm group flex p-3 w-full justify-start font-medium cursor-pointer hover:text-white hover:bg-white/10 rounded-lg transition text-zinc-400"
                >
                    <div className="flex items-center flex-1">
                        <Settings className="h-5 w-5 mr-3 text-gray-400" />
                        Settings
                    </div>
                </Link>
            </div>
        </div>
    )
}
