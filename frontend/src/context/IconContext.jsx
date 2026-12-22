
import { createContext, useContext } from "react";
import {useStoredState} from '../services/useStoredState'
import { initialIcons } from "../data/communicationData";

const IconContext = createContext(null);

export function IconProvider({ children }) {
  const [icons,setIcons,ready,error] = useStoredState('device-board',initialIcons);
  if (!ready) return <p>Opening board…</p>;

  return (
    <IconContext.Provider value={{ icons, setIcons }}>
      {error && <p role="alert">Board changes cannot be saved on this device.</p>}
      {children}
    </IconContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useIcons() {
  const context = useContext(IconContext);

  if (!context) {
    throw new Error("useIcons must be used within IconProvider");
  }

  return context;
}
