
import { createContext, useContext, useState } from "react";
import { initialIcons } from "../data/communicationData";

const IconContext = createContext(null);

export function IconProvider({ children }) {
  const [icons, setIcons] = useState(initialIcons);

  return (
    <IconContext.Provider value={{ icons, setIcons }}>
      {children}
    </IconContext.Provider>
  );
}

export function useIcons() {
  const context = useContext(IconContext);

  if (!context) {
    throw new Error("useIcons must be used within IconProvider");
  }

  return context;
}
