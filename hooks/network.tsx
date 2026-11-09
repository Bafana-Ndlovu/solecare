import NetInfo from '@react-native-community/netinfo';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const NetworkContext = createContext(true);

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [online, setOnline] = useState(true);
  useEffect(
    () =>
      NetInfo.addEventListener((state) => {
        setOnline(state.isConnected !== false && state.isInternetReachable !== false);
      }),
    [],
  );
  return <NetworkContext.Provider value={online}>{children}</NetworkContext.Provider>;
}

/** true while the phone has internet (PRD 12.1 Offline) */
export const useOnline = () => useContext(NetworkContext);
