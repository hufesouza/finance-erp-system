"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Scale } from "lucide-react"

export default function BalanceSheetPage() {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Balanço Patrimonial (Balance Sheet)</h2>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Assets</CardTitle>
                        <Scale className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-700">$973,000.00</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Liabilities</CardTitle>
                        <Scale className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-700">$455,200.00</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Net Worth (Equity)</CardTitle>
                        <Scale className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-700">$517,800.00</div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                {/* ASSETS */}
                <div className="space-y-4">
                    <h3 className="text-lg font-bold text-green-700 uppercase tracking-wider border-b-2 border-green-700 pb-1">Assets</h3>

                    <Card>
                        <CardHeader className="py-3"><CardTitle className="text-base">Current Assets</CardTitle></CardHeader>
                        <CardContent className="py-2">
                            <div className="flex justify-between py-1 border-b border-dashed">
                                <span>Cash & Equivalents</span>
                                <span className="font-mono">$23,000.00</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-dashed">
                                <span>Short Term Investments</span>
                                <span className="font-mono">$100,000.00</span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="py-3"><CardTitle className="text-base">Long Term Assets</CardTitle></CardHeader>
                        <CardContent className="py-2">
                            <div className="flex justify-between py-1 border-b border-dashed">
                                <span>Real Estate</span>
                                <span className="font-mono">$800,000.00</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-dashed">
                                <span>Vehicle</span>
                                <span className="font-mono">$50,000.00</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* LIABILITIES */}
                <div className="space-y-4">
                    <h3 className="text-lg font-bold text-red-700 uppercase tracking-wider border-b-2 border-red-700 pb-1">Liabilities</h3>

                    <Card>
                        <CardHeader className="py-3"><CardTitle className="text-base">Current Liabilities</CardTitle></CardHeader>
                        <CardContent className="py-2">
                            <div className="flex justify-between py-1 border-b border-dashed">
                                <span>Credit Cards</span>
                                <span className="font-mono">$5,200.00</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-dashed">
                                <span>Loans (Short Term)</span>
                                <span className="font-mono">$0.00</span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="py-3"><CardTitle className="text-base">Long Term Liabilities</CardTitle></CardHeader>
                        <CardContent className="py-2">
                            <div className="flex justify-between py-1 border-b border-dashed">
                                <span>Mortgage Principal</span>
                                <span className="font-mono">$450,000.00</span>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="p-4 bg-blue-50 rounded-xl mt-8">
                        <div className="flex justify-between items-center">
                            <span className="text-lg font-bold text-blue-900">Total Equity</span>
                            <span className="text-xl font-bold text-blue-900">$517,800.00</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
