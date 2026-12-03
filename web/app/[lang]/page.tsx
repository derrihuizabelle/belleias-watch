import { InfoPanel } from "@/components/info-panel";
import { WhaleMap, type MapText } from "@/components/whale-map";
import { getDictionary, getLocale } from "@/lib/dictionaries";
import { getFormatters } from "@/lib/format";
import { localeTags } from "@/lib/i18n";
import { getMapLayers } from "@/lib/map-data";
import { preconnect } from "react-dom";
import styles from "./page.module.css";

export default async function Home() {
  // Start the TLS handshake for the basemap before the map script loads.
  preconnect("https://tiles.openfreemap.org", { crossOrigin: "anonymous" });
  const locale = await getLocale();
  const dict = await getDictionary(locale);
  const format = getFormatters(locale);
  const layers = getMapLayers(format, dict.calendar.records);
  // Only plain strings cross to the client map.
  const mapText: MapText = { ...dict.map, latestHint: dict.map.latestHint(format.whole(layers.sightings.length)) };

  return (
    <main className={styles.layout}>
      <WhaleMap layers={layers} text={mapText} intlLocale={localeTags[locale]} />
      <InfoPanel locale={locale} dict={dict} format={format} />
    </main>
  );
}
