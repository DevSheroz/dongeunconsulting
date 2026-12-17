import { useAuth } from '../contexts/AuthContext';
import { isReadOnlyRole } from '../lib/permissions';

/**
 * False for a read-only role (ACCOUNTANT): hide create/edit/delete controls.
 * Only presentation - the database refuses the writes regardless.
 */
export const useCanEdit = (): boolean => {
  const { role } = useAuth();
  return !isReadOnlyRole(role);
};
