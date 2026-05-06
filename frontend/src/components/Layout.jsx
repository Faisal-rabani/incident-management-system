import React from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { useWebSocket } from '../services/WebSocketContext';

export default function Layout() {
    const { connected } = useWebSocket();

    return (
        <div className="min-h-screen flex flex-col">
            {/* Top Nav */}
            <header className="bg-gray-900 border-b border-gray-800 px-6 py-3 flex items-center justify-between sticky top-0 z-50">
                <div className="flex items-center gap-3">
                    <span className="text-2xl">🚨</span>
                    <span className="text-lg font-bold text-white tracking-tight">
                        Incident Management System
                    </span>
                </div>
                <nav className="flex items-center gap-6">
                    <NavLink
                        to="/dashboard"
                        className={( { isActive } ) =>
                            `text-sm font-medium transition-colors ${isActive ? 'text-blue-400' : 'text-gray-400 hover:text-white'
                            }`
                        }
                    >
                        Dashboard
                    </NavLink>
                    <div className="flex items-center gap-2">
                        <span
                            className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400 animate-pulse' : 'bg-red-500'}`}
                        />
                        <span className="text-xs text-gray-500">{connected ? 'Live' : 'Offline'}</span>
                    </div>
                </nav>
            </header>

            {/* Main Content */}
            <main className="flex-1 px-6 py-6 max-w-screen-2xl mx-auto w-full">
                <Outlet />
            </main>

            <footer className="text-center text-xs text-gray-700 py-3 border-t border-gray-800">
                IMS v1.0.0 — Production Grade Incident Management
            </footer>
        </div>
    );
}
