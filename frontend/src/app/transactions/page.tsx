"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { Trash2, Pencil } from "lucide-react";

export default function TransactionsPage() {
    const { token, isAuthenticated } = useAuth();
    const router = useRouter();
    const [transactions, setTransactions] = useState<any[]>([]);
    const [accounts, setAccounts] = useState<any[]>([]);
    const [newTransaction, setNewTransaction] = useState({
        date: new Date().toISOString().split('T')[0],
        description: "",
        amount: 0,
        category: "",
        type: "expense",
        account_id: "",
        is_recurring: false
    });
    const [file, setFile] = useState<File | null>(null);

    // Filter States
    const [filterMonth, setFilterMonth] = useState("");
    const [filterYear, setFilterYear] = useState("");
    const [filterCategory, setFilterCategory] = useState("");
    const [filterSearch, setFilterSearch] = useState("");

    // Edit State
    const [editingId, setEditingId] = useState<number | null>(null);
    const [uploadAccountId, setUploadAccountId] = useState("");

    useEffect(() => {
        if (!isAuthenticated) {
            router.push("/login");
            return;
        }
        fetchTransactions();
        fetchAccounts();
    }, [isAuthenticated, token, filterMonth, filterYear, filterCategory, filterSearch]);

    const fetchTransactions = async () => {
        if (!token) return;
        try {
            const params = new URLSearchParams();
            if (filterMonth) params.append("month", filterMonth);
            if (filterYear) params.append("year", filterYear);
            if (filterCategory && filterCategory !== 'All') params.append("category", filterCategory);
            if (filterSearch) params.append("search", filterSearch);

            const res = await fetch(`http://localhost:8000/transactions/?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setTransactions(await res.json());
        } catch (e) {
            console.error("Failed to fetch transactions");
        }
    };

    const fetchAccounts = async () => {
        if (!token) return;
        try {
            const res = await fetch("http://localhost:8000/accounts/", {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) setAccounts(await res.json());
        } catch (e) {
            console.error("Failed to fetch accounts");
        }
    };

    const handleEdit = (t: any) => {
        setNewTransaction({
            date: t.date.split('T')[0],
            description: t.description,
            amount: t.amount,
            category: t.category,
            type: t.type,
            account_id: t.account_id ? t.account_id.toString() : "",
            is_recurring: t.is_recurring || false
        });
        setEditingId(t.id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setNewTransaction({
            date: new Date().toISOString().split('T')[0],
            description: "",
            amount: 0,
            category: "",
            type: "expense",
            account_id: "",
            is_recurring: false
        });
    };

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;
        try {
            const payload = {
                ...newTransaction,
                account_id: newTransaction.account_id ? parseInt(newTransaction.account_id) : null
            };

            const url = editingId
                ? `http://localhost:8000/transactions/${editingId}`
                : "http://localhost:8000/transactions/";

            const method = editingId ? "PUT" : "POST";

            const res = await fetch(url, {
                method: method,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                fetchTransactions();
                fetchAccounts();
                handleCancelEdit(); // Resets form
            } else {
                console.error("Failed to save transaction");
            }
        } catch (e) {
            console.error("Error saving transaction");
        }
    };

    const handleFileUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file || !token) return;
        const formData = new FormData();
        formData.append("file", file);
        if (uploadAccountId) {
            formData.append("account_id", uploadAccountId);
        }

        try {
            const res = await fetch("http://localhost:8000/transactions/upload", {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
                body: formData
            });
            if (res.ok) {
                fetchTransactions();
                setFile(null);
                setUploadAccountId("");
                console.log("Upload successful");
            } else {
                console.error("Upload failed");
            }
        } catch (e) {
            console.error("Error uploading file");
        }
    };

    const handleDelete = async (id: number) => {
        if (!token) return;
        try {
            const res = await fetch(`http://localhost:8000/transactions/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                fetchTransactions();
                fetchAccounts();
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleClearAll = async () => {
        if (!confirm("Are you sure? This will delete ALL transactions and revert account balances. This cannot be undone.")) return;
        if (!token) return;
        try {
            const res = await fetch("http://localhost:8000/transactions/all", {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                fetchTransactions();
                fetchAccounts();
            } else {
                console.error("Failed to clear transactions");
            }
        } catch (e) {
            console.error(e);
        }
    };

    const categories = ['All', 'Food', 'Transport', 'Shopping', 'Utilities', 'Entertainment', 'Travel', 'Health', 'General'];

    return (
        <div className="p-8 space-y-8">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Manage Transactions</h1>
                <Button variant="destructive" onClick={handleClearAll}>
                    <Trash2 className="mr-2 h-4 w-4" /> Clear All Transactions
                </Button>
            </div>

            {/* Filters */}
            <Card>
                <CardContent className="p-4 flex gap-4 items-center">
                    <select className="p-2 border rounded" value={filterMonth} onChange={e => setFilterMonth(e.target.value)}>
                        <option value="">All Months</option>
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                            <option key={m} value={m}>{new Date(0, m - 1).toLocaleString('default', { month: 'long' })}</option>
                        ))}
                    </select>
                    <select className="p-2 border rounded" value={filterYear} onChange={e => setFilterYear(e.target.value)}>
                        <option value="">All Years</option>
                        {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <select className="p-2 border rounded" value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
                        <option value="">All Categories</option>
                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <input
                        placeholder="Search description..."
                        className="p-2 border rounded flex-1"
                        value={filterSearch}
                        onChange={e => setFilterSearch(e.target.value)}
                    />
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Manual Entry */}
                <Card>
                    <CardHeader><CardTitle>{editingId ? "Edit Transaction" : "Manual Entry"}</CardTitle></CardHeader>
                    <CardContent>
                        <form onSubmit={handleManualSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <input
                                    type="date"
                                    className="w-full p-2 border rounded"
                                    value={newTransaction.date}
                                    onChange={e => setNewTransaction({ ...newTransaction, date: e.target.value })}
                                />
                                <select
                                    className="w-full p-2 border rounded"
                                    value={newTransaction.account_id}
                                    onChange={e => setNewTransaction({ ...newTransaction, account_id: e.target.value })}
                                    required
                                >
                                    <option value="">Select Account</option>
                                    {accounts.map((acc: any) => (
                                        <option key={acc.id} value={acc.id}>{acc.name} ({acc.type})</option>
                                    ))}
                                </select>
                            </div>
                            <input
                                type="text"
                                placeholder="Description"
                                className="w-full p-2 border rounded"
                                value={newTransaction.description}
                                onChange={e => setNewTransaction({ ...newTransaction, description: e.target.value })}
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <input
                                    type="number"
                                    placeholder="Amount"
                                    className="w-full p-2 border rounded"
                                    value={newTransaction.amount}
                                    onChange={e => setNewTransaction({ ...newTransaction, amount: parseFloat(e.target.value) })}
                                />
                                <select
                                    className="w-full p-2 border rounded"
                                    value={newTransaction.type}
                                    onChange={e => setNewTransaction({ ...newTransaction, type: e.target.value })}
                                >
                                    <option value="income">Income</option>
                                    <option value="expense">Expense</option>
                                </select>
                            </div>
                            <input
                                type="text"
                                placeholder="Category"
                                className="w-full p-2 border rounded"
                                value={newTransaction.category}
                                onChange={e => setNewTransaction({ ...newTransaction, category: e.target.value })}
                            />
                            <label className="flex items-center space-x-2">
                                <input
                                    type="checkbox"
                                    checked={newTransaction.is_recurring}
                                    onChange={e => setNewTransaction({ ...newTransaction, is_recurring: e.target.checked })}
                                />
                                <span className="text-sm">Recurring Monthly?</span>
                            </label>

                            <div className="flex gap-2">
                                <Button type="submit" className="flex-1">{editingId ? "Update Transaction" : "Add Transaction"}</Button>
                                {editingId && (
                                    <Button type="button" variant="outline" onClick={handleCancelEdit}>Cancel</Button>
                                )}
                            </div>
                        </form>
                    </CardContent>
                </Card>

                {/* CSV Upload */}
                <Card>
                    <CardHeader><CardTitle>CSV Upload</CardTitle></CardHeader>
                    <CardContent>
                        <form onSubmit={handleFileUpload} className="space-y-4">
                            <select
                                className="w-full p-2 border rounded"
                                value={uploadAccountId}
                                onChange={e => setUploadAccountId(e.target.value)}
                            >
                                <option value="">Select Account (Optional)</option>
                                {accounts.map((acc: any) => (
                                    <option key={acc.id} value={acc.id}>{acc.name} ({acc.type})</option>
                                ))}
                            </select>
                            <div className="border-2 border-dashed border-gray-300 p-8 text-center rounded-lg">
                                <input
                                    type="file"
                                    accept=".csv"
                                    onChange={e => setFile(e.target.files?.[0] || null)}
                                    className="block w-full text-sm text-gray-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-violet-50 file:text-violet-700
                    hover:file:bg-violet-100"
                                />
                                <p className="mt-2 text-sm text-gray-500">
                                    Required columns: date, description, amount, category, type
                                </p>
                            </div>
                            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={!file}>
                                {file ? "Process & Upload CSV" : "Select a File First"}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>

            {/* List */}
            <Card>
                <CardHeader><CardTitle>Recent Transactions</CardTitle></CardHeader>
                <CardContent>
                    <div className="overflow-auto max-h-[500px]">
                        <table className="w-full text-left">
                            <thead className="sticky top-0 bg-white">
                                <tr className="border-b">
                                    <th className="p-2">Date</th>
                                    <th className="p-2">Account</th>
                                    <th className="p-2">Description</th>
                                    <th className="p-2">Category</th>
                                    <th className="p-2">Amount</th>
                                    <th className="p-2">Type</th>
                                    <th className="p-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((t: any) => {
                                    const accountName = accounts.find((a: any) => a.id === t.account_id)?.name || '-';
                                    return (
                                        <tr key={t.id} className="border-b hover:bg-gray-50">
                                            <td className="p-2">{new Date(t.date).toLocaleDateString()}</td>
                                            <td className="p-2 text-xs text-gray-500">{accountName}</td>
                                            <td className="p-2">{t.description}</td>
                                            <td className="p-2">{t.category}</td>
                                            <td className="p-2 font-mono">{t.amount.toFixed(2)}</td>
                                            <td className={`p-2 ${t.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                                {t.type}
                                            </td>
                                            <td className="p-2 space-x-2">
                                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => handleEdit(t)}>
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-red-500 hover:text-red-700" onClick={() => handleDelete(t.id)}>
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
