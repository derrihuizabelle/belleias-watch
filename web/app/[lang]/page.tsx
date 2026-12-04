import { InfoPanel } from "@/components/info-panel";
import { WhaleMap } from "@/components/whale-map";
import { getDictionary, getLocale } from "@/lib/dictionaries";
import { getFormatters } from "@/lib/format";
import { getMapLayers, seasons } from "@/lib/map-data";
import { preconnect } from "react-dom";
import styles from "./page.module.css";

export default async function Home() {
  // Start the TLS handshake for the basemap before the map script loads.
  preconnect("https://tiles.openfreemap.org", { crossOrigin: "anonymous" });
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const format = getFormatters(locale);
  const layers = getMapLayers(format, dict.calendar.records);

  return (
    <main className={styles.layout}>
      <WhaleMap layers={layers} locale={locale} seasons={seasons} />
      <InfoPanel locale={locale} dict={dict} format={format} />
    </main>
  );
}
