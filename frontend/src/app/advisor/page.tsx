"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Bot, MessageSquare, AlertCircle } from "lucide-react"

export default function AdvisorPage() {
    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">AI Financial Advisor</h2>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <div className="col-span-4 space-y-4">
                    <Card className="h-[600px] flex flex-col">
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Bot className="mr-2 h-5 w-5 text-green-500" />
                                FinanElite Advisor
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex-1 flex flex-col">
                            <div className="flex-1 bg-gray-50 rounded p-4 space-y-4 overflow-y-auto mb-4">
                                <div className="flex justify-start">
                                    <div className="bg-white border rounded-lg p-3 max-w-[80%] shadow-sm">
                                        <p className="text-sm">Hello! I am your personal CFO. I have analyzed your last month&apos;s data.</p>
                                    </div>
                                </div>
                                <div className="flex justify-start">
                                    <div className="bg-white border rounded-lg p-3 max-w-[80%] shadow-sm">
                                        <p className="text-sm">You have a free cash flow of <span className="font-bold text-green-600">$12,231.89</span> this month. Based on your goal of reaching <span className="font-bold">$2M</span>, I recommend allocating 80% of this surplus to your S&P 500 ETF and 20% to cash reserves.</p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <input className="flex-1 border rounded-md px-3 py-2 text-sm" placeholder="Ask your CFO anything..." />
                                <button className="bg-black text-white rounded-md px-4 py-2 text-sm font-medium">Send</button>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="col-span-3 space-y-4">
                    <Card>
                        <CardHeader><CardTitle className="flex items-center"><AlertCircle className="mr-2 text-yellow-500 h-5 w-5" /> Alerts & Insights</CardTitle></CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="p-3 bg-yellow-50 border border-yellow-100 rounded-lg">
                                    <h4 className="font-bold text-yellow-800 text-sm">Recurring Subscription Detect</h4>
                                    <p className="text-xs text-yellow-700 mt-1">Found a duplicate &quot;Netflix&quot; charge on 12/01 and 12/02.</p>
                                </div>
                                <div className="p-3 bg-green-50 border border-green-100 rounded-lg">
                                    <h4 className="font-bold text-green-800 text-sm">Dividend Income</h4>
                                    <p className="text-xs text-green-700 mt-1">Your dividend income grew by 5% compared to last quarter.</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
