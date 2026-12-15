import React from 'react';
import { Audit } from '../components/LocalWorkspaces';
export const AdminSecurityAuditPage = ({ initialTab }) => <Audit security={initialTab === 'security'} />;
