import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import IncidentDetail from './pages/IncidentDetail';
import { WebSocketProvider } from './services/WebSocketContext';

export default function App() {
    return (
        <BrowserRouter>
            <WebSocketProvider>
                <Toaster
                    position="top-right"
                    toastOptions={{
                        style: { background: '#1f2937', color: '#f9fafb', border: '1px solid #374151' },
                    }}
                />
                <Routes>
                    <Route path="/" element={<Layout />}>
                        <Route index element={<Navigate to="/dashboard" replace />} />
                        <Route path="dashboard" element={<Dashboard />} />
                        <Route path="incidents/:id" element={<IncidentDetail />} />
                    </Route>
                </Routes>
            </WebSocketProvider>
        </BrowserRouter>
    );
}
