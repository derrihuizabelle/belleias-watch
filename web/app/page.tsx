import { InfoPanel } from "@/components/info-panel";
import { WhaleMap } from "@/components/whale-map";
import { mapLayers } from "@/lib/map-data";
import { preconnect } from "react-dom";
import styles from "./page.module.css";

export default function Home() {
  // Start the TLS handshake for the basemap before the map script loads.
  preconnect("https://tiles.openfreemap.org", { crossOrigin: "anonymous" });
  return (
    <main className={styles.layout}>
      <WhaleMap layers={mapLayers} />
      <InfoPanel />
    </main>
  );
}
