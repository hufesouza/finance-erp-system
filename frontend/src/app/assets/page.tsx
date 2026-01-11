"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Building, Car, Wallet, TrendingUp, PiggyBank, Briefcase } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useEffect, useState } from "react"
import { formatCurrency } from "@/lib/utils"

interface AssetAccount {
    id: number;
    name: string;
    type: string;
    balance: number;
}

interface AssetsData {
    net_worth: number;
    liquid_total: number;
    fixed_total: number;
    liquid_assets: AssetAccount[];
    fixed_assets: AssetAccount[];
}

export default function AssetsPage() {
    const { token } = useAuth();
    const [data, setData] = useState<AssetsData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!token) return;

        fetch("http://localhost:8000/analytics/assets", {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => res.json())
            .then(data => {
                setData(data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to fetch assets", err);
                setLoading(false);
            });
    }, [token]);

    if (loading) return <div className="p-8">Loading assets...</div>;

    const netWorth = data?.net_worth || 0;
    const liquidTotal = data?.liquid_total || 0;
    const fixedTotal = data?.fixed_total || 0;

    const getIcon = (type: string) => {
        const t = type.toLowerCase();
        if (t.includes('vehicle')) return <Car className="h-4 w-4 text-gray-500" />;
        if (t.includes('real_estate') || t.includes('property')) return <Building className="h-4 w-4 text-gray-500" />;
        if (t.includes('invest')) return <TrendingUp className="h-4 w-4 text-green-500" />;
        if (t.includes('saving')) return <PiggyBank className="h-4 w-4 text-blue-500" />;
        if (t.includes('cash') || t.includes('checking') || t.includes('bank')) return <Wallet className="h-4 w-4 text-gray-500" />;
        return <Briefcase className="h-4 w-4 text-gray-500" />;
    };

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Assets & Net Worth</h2>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Net Worth</CardTitle>
                        <TrendingUp className={`h-4 w-4 ${netWorth >= 0 ? 'text-green-500' : 'text-red-500'}`} />
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${netWorth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {formatCurrency(netWorth)}
                        </div>
                        <p className="text-xs text-muted-foreground">Total Assets - Total Liabilities</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Liquid Assets</CardTitle>
                        <Wallet className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-600">
                            {formatCurrency(liquidTotal)}
                        </div>
                        <p className="text-xs text-muted-foreground">Cash, Savings, Investments</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Fixed Assets</CardTitle>
                        <Building className="h-4 w-4 text-purple-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-purple-600">
                            {formatCurrency(fixedTotal)}
                        </div>
                        <p className="text-xs text-muted-foreground">Real Estate, Vehicles, etc.</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-4">
                    <h3 className="text-xl font-bold">Liquid Assets</h3>
                    {data?.liquid_assets.map(asset => (
                        <Card key={asset.id}>
                            <CardHeader className="pb-2">
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-2">
                                        {getIcon(asset.type)}
                                        <CardTitle className="text-lg">{asset.name}</CardTitle>
                                    </div>
                                    <span className="font-bold text-lg text-blue-600">{formatCurrency(asset.balance)}</span>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="flex justify-between">
                                    <span className="text-xs text-gray-400 uppercase">{asset.type}</span>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                    {(!data?.liquid_assets || data.liquid_assets.length === 0) && (
                        <div className="text-gray-500">No liquid assets found.</div>
                    )}
                </div>

                <div className="space-y-4">
                    <h3 className="text-xl font-bold">Fixed Assets</h3>
                    {data?.fixed_assets.map(asset => (
                        <Card key={asset.id}>
                            <CardHeader className="pb-2">
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-2">
                                        {getIcon(asset.type)}
                                        <CardTitle className="text-lg">{asset.name}</CardTitle>
                                    </div>
                                    <span className="font-bold text-lg text-purple-600">{formatCurrency(asset.balance)}</span>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="flex justify-between">
                                    <span className="text-xs text-gray-400 uppercase">{asset.type}</span>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                    {(!data?.fixed_assets || data.fixed_assets.length === 0) && (
                        <div className="text-gray-500">No fixed assets found.</div>
                    )}
                </div>
            </div>
        </div>
    )
}
