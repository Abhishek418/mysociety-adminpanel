import { useEffect, useState, useMemo } from 'react';
import { Users, CreditCard, Receipt, Activity, ChevronRight, TrendingUp } from 'lucide-react';
import { api } from '../lib/api';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

interface DashboardSummary {
  societyFund: number;
  monthlySpend: number;
  outstandingDues: number;
  totalResidents: number;
  activeNotices: Array<{
    text: string;
    timeAgo: string;
    type: string;
  }>;
  recentExpenses: Array<{
    id: string;
    description: string;
    amount: number;
    expenseDate: string;
    category: string;
  }>;
}

interface FundAnalytics {
  month: number;
  income: number;
  expense: number;
}

export default function DashboardScreen() {
    const [summary, setSummary] = useState<DashboardSummary | null>(null);
    const [analytics, setAnalytics] = useState<FundAnalytics[]>([]);
    const [loading, setLoading] = useState(true);
    const [analyticsLoading, setAnalyticsLoading] = useState(true);

    const currentYear = new Date().getFullYear();

    useEffect(() => {
        const fetchSummary = async () => {
            try {
                const res = await api.get('/dashboard/summary');
                setSummary(res.data);
            } catch (err) {
                console.error("Failed to fetch dashboard summary", err);
            } finally {
                setLoading(false);
            }
        };

        const fetchAnalytics = async () => {
            try {
                const res = await api.get(`/dashboard/fund/analytics?year=${currentYear}`);
                setAnalytics(res.data);
            } catch (err) {
                console.error("Failed to fetch fund analytics", err);
            } finally {
                setAnalyticsLoading(false);
            }
        };

        fetchSummary();
        fetchAnalytics();
    }, [currentYear]);

    const chartData = useMemo(() => {
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        // Ensure we have all 12 months even if API returns partial
        return Array.from({ length: 12 }, (_, i) => {
            const data = analytics.find(a => a.month === i + 1);
            return {
                name: monthNames[i],
                Income: data?.income || 0,
                Expense: data?.expense || 0,
            };
        });
    }, [analytics]);

    if (loading) {
        return <div className="p-8 text-gray-500 dark:text-gray-400">Loading Dashboard...</div>;
    }

    const { societyFund = 0, outstandingDues = 0, totalResidents = 0, activeNotices = [], recentExpenses = [] } = summary || {};

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard Overview</h1>
                <p className="text-gray-500 dark:text-gray-400">Monitoring society funds and residency status.</p>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 p-6 flex flex-col justify-center">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                            <CreditCard size={20} />
                        </div>
                        <h2 className="text-sm font-semibold text-gray-600 dark:text-gray-300">Total Society Fund</h2>
                    </div>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">₹{societyFund.toLocaleString('en-IN')}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Current balance in main vault</p>
                </div>

                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 p-6 flex flex-col justify-center">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                            <Receipt size={20} />
                        </div>
                        <h2 className="text-sm font-semibold text-gray-600 dark:text-gray-300">Outstanding Dues</h2>
                    </div>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">₹{outstandingDues.toLocaleString('en-IN')}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Pending payments this month</p>
                </div>

                 <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 p-6 flex flex-col justify-center">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                            <Users size={20} />
                        </div>
                        <h2 className="text-sm font-semibold text-gray-600 dark:text-gray-300">Total Residents</h2>
                    </div>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">{totalResidents}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Registered Accounts</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Notice Board (Static Demo) */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 p-6 lg:col-span-1">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Active Notices</h3>
                    </div>
                    <ul className="space-y-4">
                        {activeNotices.length === 0 ? (
                            <p className="text-sm text-gray-500 dark:text-gray-400">No active notices.</p>
                        ) : (
                            activeNotices.map((notice, i) => (
                                <li key={i} className="flex gap-3 items-start">
                                    <div className={`mt-1 p-1 rounded ${
                                        notice.type === 'success' ? 'bg-emerald-50 text-emerald-600' :
                                        notice.type === 'warning' ? 'bg-amber-50 text-amber-600' :
                                        'bg-blue-50 text-blue-600'
                                    }`}>
                                        <Activity size={16}/>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-800 dark:text-gray-100 font-medium">{notice.text}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{notice.timeAgo}</p>
                                    </div>
                                </li>
                            ))
                        )}
                    </ul>
                </div>

                {/* Recent Expenses List */}
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 p-6 lg:col-span-2">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Recent Audit History</h3>
                        <button className="text-sm text-emerald-600 font-medium hover:text-emerald-700 flex items-center">
                            View All <ChevronRight size={16} />
                        </button>
                    </div>
                    
                    {recentExpenses.length === 0 ? (
                        <p className="text-sm text-gray-500 dark:text-gray-400 py-4">No recent expenses found.</p>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {recentExpenses.map(exp => (
                                <div key={exp.id} className="py-3 flex justify-between items-center">
                                    <div>
                                        <p className="text-sm font-medium text-gray-900 dark:text-white">{exp.description || exp.category}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {new Date(exp.expenseDate).toLocaleDateString()} • {exp.category}
                                        </p>
                                    </div>
                                    <span className="font-semibold text-red-600">-₹{exp.amount.toLocaleString('en-IN')}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 p-6">
                <div className="flex items-center gap-2 mb-6">
                    <TrendingUp size={20} className="text-emerald-600" />
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Fund Analytics ({currentYear})</h3>
                </div>
                
                <div className="h-80 w-full font-sans">
                    {analyticsLoading ? (
                        <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">Loading Chart...</div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={chartData}
                                margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                <XAxis 
                                    dataKey="name" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#6b7280', fontSize: 12 }}
                                    dy={10}
                                />
                                <YAxis 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fill: '#6b7280', fontSize: 12 }}
                                    tickFormatter={(val) => `₹${val >= 1000 ? (val/1000).toFixed(0) + 'k' : val}`}
                                />
                                <Tooltip 
                                    cursor={{ fill: '#f9fafb' }}
                                    contentStyle={{ 
                                        borderRadius: '8px', 
                                        border: '1px solid #f3f4f6',
                                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                        fontSize: '12px'
                                    }}
                                    formatter={(value: any) => [`₹${value?.toLocaleString() || 0}`, '']}
                                />
                                <Legend 
                                    verticalAlign="top" 
                                    align="right" 
                                    iconType="circle"
                                    wrapperStyle={{ paddingBottom: '20px', fontSize: '12px' }}
                                />
                                <Bar 
                                    dataKey="Income" 
                                    fill="#10b981" 
                                    radius={[4, 4, 0, 0]} 
                                    maxBarSize={40}
                                />
                                <Bar 
                                    dataKey="Expense" 
                                    fill="#ef4444" 
                                    radius={[4, 4, 0, 0]} 
                                    maxBarSize={40}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </div>
        </div>
    );
}
