import { useCentralDataContext } from '../contexts/CentralDataContext';

export const useCentralData = () => {
  return useCentralDataContext();
};
