import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Wrench, CreditCard, Receipt, Settings, LogOut, Landmark } from 'lucide-react';

const navItems = [
    { label: 'Dashboard', path: '/', icon: LayoutDashboard },
    { label: 'Residents Ledger', path: '/residents', icon: Users },
    { label: 'Maintenance', path: '/maintenance', icon: Wrench },
    { label: 'Payments', path: '/payments', icon: CreditCard },
    { label: 'Expenses', path: '/expenses', icon: Receipt },
    { label: 'Society Fund', path: '/fund', icon: Landmark },
    { label: 'Settings', path: '/settings', icon: Settings },
];

export default function Layout() {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('admin_token');
        navigate('/login');
    };

    return (
        <div className="flex h-screen bg-gray-50 dark:bg-slate-900 overflow-hidden">
            {/* Sidebar */}
            <aside className="w-64 bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700 flex flex-col">
                <div className="p-6">
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">Society Admin</h1>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Management Portal</p>
                </div>
                
                <nav className="flex-1 px-4 space-y-2 mt-4">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                                        isActive
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 dark:bg-slate-800'
                                    }`
                                }
                            >
                                <Icon size={20} />
                                {item.label}
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-gray-200 dark:border-slate-700">
                    <div className="flex items-center gap-3 px-4 py-2 mb-4">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold">
                            SA
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">Admin</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Super Admin</p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors"
                    >
                        <LogOut size={20} />
                        Logout
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-slate-900 p-8">
                <Outlet />
            </main>
        </div>
    );
}
