"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditCard, Wallet, TrendingUp, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

export default function AccountsPage() {
    const { token, isAuthenticated } = useAuth();
    const router = useRouter();
    const [accounts, setAccounts] = useState([]);
    const [isAdding, setIsAdding] = useState(false);
    const [newAccount, setNewAccount] = useState({
        name: "",
        type: "bank",
        balance: 0,
        credit_limit: 0,
        closing_day: 1,
        due_day: 10
    });

    useEffect(() => {
        if (!isAuthenticated) return;
        fetchAccounts();
    }, [isAuthenticated, token]);

    const fetchAccounts = async () => {
        try {
            const res = await fetch("http://localhost:8000/accounts/", {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                setAccounts(await res.json());
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch("http://localhost:8000/accounts/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(newAccount)
            });
            if (res.ok) {
                fetchAccounts();
                setIsAdding(false);
                setNewAccount({ name: "", type: "bank", balance: 0, credit_limit: 0, closing_day: 1, due_day: 10 });
            } else {
                const errData = await res.json().catch(() => ({ detail: "Unknown Error" }));
                console.error("Account Creation Failed:", errData);
                alert(`Error creating account: ${JSON.stringify(errData.detail || errData)}`);
            }
        } catch (e) {
            console.error(e);
            alert("Network error occurred.");
        }
    };

    const handleDelete = async (id: number) => {
        // if (!confirm("Are you sure?")) return; // Temporarily disabled for easier testing
        try {
            await fetch(`http://localhost:8000/accounts/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchAccounts();
        } catch (e) { console.error(e); }
    }

    const getIcon = (type: string) => {
        switch (type) {
            case "bank": return <Wallet className="h-5 w-5 text-green-500" />;
            case "credit_card": return <CreditCard className="h-5 w-5 text-orange-500" />;
            case "investment": return <TrendingUp className="h-5 w-5 text-blue-500" />;
            default: return <Wallet />;
        }
    };

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight">Accounts & Cards</h2>
                <Button onClick={() => setIsAdding(!isAdding)}>
                    <Plus className="mr-2 h-4 w-4" /> Add Account
                </Button>
            </div>

            {isAdding && (
                <Card className="mb-6 border-blue-200 bg-blue-50/50">
                    <CardHeader><CardTitle>New Account</CardTitle></CardHeader>
                    <CardContent>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <input
                                    placeholder="Account Name (e.g. NuBank)"
                                    className="p-2 border rounded"
                                    value={newAccount.name}
                                    onChange={e => setNewAccount({ ...newAccount, name: e.target.value })}
                                    required
                                />
                                <select
                                    className="p-2 border rounded"
                                    value={newAccount.type}
                                    onChange={e => setNewAccount({ ...newAccount, type: e.target.value })}
                                >
                                    <option value="bank">Bank Account</option>
                                    <option value="credit_card">Credit Card</option>
                                    <option value="investment">Investment</option>
                                </select>
                                <input
                                    type="number"
                                    placeholder="Current Balance / Limit Used"
                                    className="p-2 border rounded"
                                    value={newAccount.balance || ''}
                                    onChange={e => setNewAccount({ ...newAccount, balance: parseFloat(e.target.value) || 0 })}
                                />
                                {newAccount.type === 'credit_card' && (
                                    <>
                                        <input
                                            type="number"
                                            placeholder="Credit Limit"
                                            className="p-2 border rounded"
                                            value={newAccount.credit_limit || ''}
                                            onChange={e => setNewAccount({ ...newAccount, credit_limit: parseFloat(e.target.value) || 0 })}
                                        />
                                        <input
                                            type="number"
                                            placeholder="Closing Day (e.g. 25)"
                                            className="p-2 border rounded"
                                            value={newAccount.closing_day || ''}
                                            onChange={e => setNewAccount({ ...newAccount, closing_day: parseInt(e.target.value) || 1 })}
                                        />
                                    </>
                                )}
                            </div>
                            <div className="flex justify-end gap-2">
                                <Button variant="ghost" onClick={() => setIsAdding(false)}>Cancel</Button>
                                <Button type="submit">Create Account</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {accounts.map((acc: any) => (
                    <Card key={acc.id}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">{acc.name}</CardTitle>
                            {getIcon(acc.type)}
                        </CardHeader>
                        <CardContent>
                            <div className={`text-2xl font-bold ${acc.balance < 0 ? 'text-red-500' : 'text-green-600'}`}>
                                €{acc.balance.toFixed(2)}
                            </div>
                            <p className="text-xs text-muted-foreground capitalize">
                                {acc.type === 'credit_card'
                                    ? `Limit: €${acc.credit_limit} | Closes day ${acc.closing_day}`
                                    : 'Checking / Savings'}
                            </p>
                            <Button variant="ghost" size="sm" className="mt-2 text-red-500 h-6 px-2" onClick={() => handleDelete(acc.id)}>
                                <Trash2 className="h-3 w-3 mr-1" /> Remove
                            </Button>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
