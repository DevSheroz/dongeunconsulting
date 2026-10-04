import React from 'react';
import { AdminShell } from './admin/AdminShell';

/**
 * The signed-in frame for every role. STUDENT was the last on the original
 * Sidebar/Header frame; with it moved over, that frame is gone and this is
 * only the name App.tsx mounts.
 */
export const MainLayout: React.FC = () => <AdminShell />;
