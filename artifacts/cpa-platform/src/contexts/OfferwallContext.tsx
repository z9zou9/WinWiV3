import { createContext, useContext, useState, type ReactNode } from "react";

interface OfferwallContextValue {
  isOfferwallOpen: boolean;
  setOfferwallOpen: (open: boolean) => void;
}

const OfferwallContext = createContext<OfferwallContextValue>({
  isOfferwallOpen: false,
  setOfferwallOpen: () => {},
});

export function OfferwallProvider({ children }: { children: ReactNode }) {
  const [isOfferwallOpen, setOfferwallOpen] = useState(false);
  return (
    <OfferwallContext.Provider value={{ isOfferwallOpen, setOfferwallOpen }}>
      {children}
    </OfferwallContext.Provider>
  );
}

export function useOfferwallOpen() {
  return useContext(OfferwallContext);
}
