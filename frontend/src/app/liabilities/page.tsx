"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CreditCard, AlertTriangle, Wallet, TrendingUp } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useEffect, useState } from "react"
import { formatCurrency } from "@/lib/utils"

interface CardData {
    id: number;
    name: string;
    limit: number;
    used: number;
    available: number;
    utilization: number;
}

interface ProjectionData {
    month: string;
    amount: number;
    details: string;
}

interface LiabilitiesData {
    cards: CardData[];
    total_debt: number;
    total_limit: number;
    utilization_overall: number;
    projections: ProjectionData[];
}

export default function LiabilitiesPage() {
    const { token } = useAuth();
    const [data, setData] = useState<LiabilitiesData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!token) return;

        fetch("http://localhost:8000/analytics/liabilities", {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => res.json())
            .then(data => {
                setData(data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to fetch liabilities", err);
                setLoading(false);
            });
    }, [token]);

    if (loading) return <div className="p-8">Loading liabilities...</div>;

    const totalDebt = data?.total_debt || 0;
    const utilization = data?.utilization_overall || 0;

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Cartões & Dívidas (Liabilities)</h2>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Credit Debt</CardTitle>
                        <CreditCard className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-orange-600">{formatCurrency(totalDebt)}</div>
                        <p className="text-xs text-muted-foreground">Across {data?.cards.length} cards</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Projected Installments (Next 6m)</CardTitle>
                        <TrendingUp className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">
                            {formatCurrency(data?.projections.reduce((a, b) => a + b.amount, 0) || 0)}
                        </div>
                        <p className="text-xs text-muted-foreground">Future commitments</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Credit Utilization</CardTitle>
                        <AlertTriangle className={`h-4 w-4 ${utilization > 30 ? 'text-yellow-500' : 'text-green-500'}`} />
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${utilization > 30 ? 'text-yellow-600' : 'text-green-600'}`}>
                            {utilization.toFixed(1)}%
                        </div>
                        <p className="text-xs text-muted-foreground">{utilization < 30 ? 'Healthy range' : 'Caution'}</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-4">
                    <h3 className="text-xl font-bold">Credit Cards</h3>
                    {data?.cards.map(card => (
                        <Card key={card.id}>
                            <CardHeader className="pb-2">
                                <div className="flex justify-between">
                                    <CardTitle className="text-lg">{card.name}</CardTitle>
                                    <CreditCard className="text-gray-400" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="flex justify-between mb-2">
                                    <span className="text-sm text-gray-500">Limit</span>
                                    <span className="font-bold">{formatCurrency(card.limit)}</span>
                                </div>
                                <div className="flex justify-between mb-2">
                                    <span className="text-sm text-gray-500">Used</span>
                                    <span className="font-bold text-red-500">{formatCurrency(card.used)}</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                                    <div
                                        className="bg-blue-600 h-2.5 rounded-full"
                                        style={{ width: `${Math.min(card.utilization, 100)}%` }}
                                    ></div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                    {(!data?.cards || data.cards.length === 0) && (
                        <div className="text-gray-500">No credit cards found.</div>
                    )}
                </div>

                <div className="space-y-4">
                    <h3 className="text-xl font-bold">Projected Installments</h3>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="space-y-4">
                                {data?.projections.map((p, idx) => (
                                    <div key={idx} className="flex items-center justify-between border-b pb-2 last:border-0">
                                        <div>
                                            <p className="font-bold">{p.month}</p>
                                            <p className="text-xs text-muted-foreground truncate max-w-[200px]">{p.details}</p>
                                        </div>
                                        <span className="font-bold text-red-600">{formatCurrency(p.amount)}</span>
                                    </div>
                                ))}
                                {(!data?.projections || data.projections.length === 0) && (
                                    <div className="text-gray-500">No future installments found.</div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
