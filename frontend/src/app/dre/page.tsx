"use client"

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowDownIcon, ArrowUpIcon, DollarSign } from "lucide-react"

export default function DREPage() {
    const { token, isAuthenticated } = useAuth();
    const [data, setData] = useState({
        revenue: {},
        fixed_expenses: {},
        variable_expenses: {},
        total_revenue: 0,
        total_fixed: 0,
        total_variable: 0,
    });

    useEffect(() => {
        if (!isAuthenticated) return;
        fetchDRE();
    }, [isAuthenticated, token]);

    const fetchDRE = async () => {
        if (!token) return;
        try {
            const res = await fetch("http://localhost:8000/analytics/dre", {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setData(await res.json());
        } catch (e) {
            console.error(e);
        }
    };

    const netResult = data.total_revenue - (data.total_fixed + data.total_variable);

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">DRE Pessoal (Statement of Income)</h2>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                        <ArrowUpIcon className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">€{data.total_revenue.toFixed(2)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                        <ArrowDownIcon className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">€{(data.total_fixed + data.total_variable).toFixed(2)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Net Result</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${netResult >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                            €{netResult.toFixed(2)}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                {/* Revenue Breakdown */}
                <Card>
                    <CardHeader><CardTitle>Revenue Breakdown</CardTitle></CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {Object.entries(data.revenue).map(([cat, amount]: any) => (
                                <div key={cat} className="flex items-center justify-between border-b pb-2">
                                    <span className="font-medium">{cat}</span>
                                    <span className="text-green-600">+€{amount.toFixed(2)}</span>
                                </div>
                            ))}
                            {Object.keys(data.revenue).length === 0 && <p className="text-muted-foreground text-sm">No revenue recorded.</p>}
                        </div>
                    </CardContent>
                </Card>

                {/* Fixed Expenses */}
                <Card>
                    <CardHeader><CardTitle>Fixed Expenses (Recurring)</CardTitle></CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {Object.entries(data.fixed_expenses).map(([cat, amount]: any) => (
                                <div key={cat} className="flex items-center justify-between border-b pb-2">
                                    <span className="font-medium">{cat}</span>
                                    <span className="text-red-600">-€{amount.toFixed(2)}</span>
                                </div>
                            ))}
                            {Object.keys(data.fixed_expenses).length === 0 && <p className="text-muted-foreground text-sm">No fixed expenses recorded.</p>}
                        </div>
                    </CardContent>
                </Card>

                {/* Variable Expenses */}
                <Card>
                    <CardHeader><CardTitle>Variable Expenses (Other)</CardTitle></CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {Object.entries(data.variable_expenses).map(([cat, amount]: any) => (
                                <div key={cat} className="flex items-center justify-between border-b pb-2">
                                    <span className="font-medium">{cat}</span>
                                    <span className="text-red-600">-€{amount.toFixed(2)}</span>
                                </div>
                            ))}
                            {Object.keys(data.variable_expenses).length === 0 && <p className="text-muted-foreground text-sm">No variable expenses recorded.</p>}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
