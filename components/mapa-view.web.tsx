import { STATUS } from "@/constants/status";
import type { MapaProps } from "@/types/mapa";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

const BRASIL: Leaflet.LatLngTuple = [-14.235, -51.925];
const ZOOM_LOCAL = 16;

export function MapaView({ coordenadas, centroAlternativo, ponto, rotuloPonto, aoMarcar, aoAbrirOcorrencia, ocorrencias, style }: MapaProps) {
  const elemento = useRef<HTMLDivElement>(null);
  const [mapaWeb, setMapaWeb] = useState<{
    mapa: Leaflet.Map;
    camada: Leaflet.TileLayer;
    leaflet: typeof Leaflet;
  } | null>(null);
  const [erro, setErro] = useState(false);
  const [falhaImagens, setFalhaImagens] = useState(false);

  useEffect(() => {
    const container = elemento.current;
    if (!container) return;

    let ativo = true;
    let mapa: Leaflet.Map | undefined;
    let observador: ResizeObserver | undefined;

    // Leaflet usa APIs do navegador e só deve ser carregado após a montagem.
    void import("leaflet").then((leaflet) => {
      if (!ativo) return;

      mapa = leaflet.map(container, { zoomControl: false });
      leaflet.control.zoom({ position: "topright" }).addTo(mapa);
      mapa.attributionControl.setPosition("bottomleft");
      mapa.attributionControl.setPrefix(false);
      let carregouImagem = false;
      const camada = leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      })
        .on("loading", () => { carregouImagem = false; })
        .on("tileload", () => {
          carregouImagem = true;
          if (ativo) setFalhaImagens(false);
        })
        .on("load", () => {
          if (ativo) setFalhaImagens(!carregouImagem);
        })
        .addTo(mapa);
      const instancia = mapa;
      if (typeof ResizeObserver !== "undefined") {
        observador = new ResizeObserver(() => instancia.invalidateSize({ pan: false }));
        observador.observe(container);
      }
      setMapaWeb({ mapa, camada, leaflet });
    }).catch(() => {
      if (ativo) setErro(true);
    });

    return () => {
      ativo = false;
      observador?.disconnect();
      mapa?.remove();
    };
  }, []);

  const centro = coordenadas ?? centroAlternativo;
  useEffect(() => {
    if (mapaWeb) {
      mapaWeb.mapa.setView(centro ? [centro.latitude, centro.longitude] : BRASIL, centro ? ZOOM_LOCAL : 4);
    }
  }, [mapaWeb, centro]);

  useEffect(() => {
    if (!mapaWeb || !coordenadas) return;
    const { mapa, leaflet } = mapaWeb;
    const posicao: Leaflet.LatLngTuple = [coordenadas.latitude, coordenadas.longitude];
    const marcador = leaflet.circleMarker(posicao, {
      radius: 9,
      color: "#fff",
      weight: 3,
      fillColor: "#1769e0",
      fillOpacity: 1,
    }).addTo(mapa).bindTooltip("Sua localização");

    return () => { marcador.remove(); };
  }, [mapaWeb, coordenadas]);

  useEffect(() => {
    if (!mapaWeb || !aoMarcar) return;
    const marcar = ({ latlng }: Leaflet.LeafletMouseEvent) => {
      const { lat, lng } = latlng.wrap();
      aoMarcar({ latitude: lat, longitude: lng });
    };
    mapaWeb.mapa.on("click", marcar);
    return () => { mapaWeb.mapa.off("click", marcar); };
  }, [mapaWeb, aoMarcar]);

  useEffect(() => {
    if (!mapaWeb || !ponto) return;
    const { mapa, leaflet } = mapaWeb;
    const texto = document.createElement("span");
    texto.textContent = rotuloPonto || "Local do reporte";
    texto.style.cssText = "display:block;max-width:190px;white-space:normal;overflow-wrap:anywhere";
    const marcador = leaflet.circleMarker([ponto.latitude, ponto.longitude], {
      radius: 8, color: "#fff", weight: 3, fillColor: "#108245", fillOpacity: 1,
      bubblingMouseEvents: false,
    }).addTo(mapa).bindTooltip(texto, { permanent: true, direction: "top" });
    return () => { marcador.remove(); };
  }, [mapaWeb, ponto, rotuloPonto]);

  useEffect(() => {
    if (!mapaWeb || !ocorrencias) return;

    const { mapa, leaflet } = mapaWeb;
    const marcadores = leaflet.layerGroup().addTo(mapa);
    for (const ocorrencia of ocorrencias) {
      const status = STATUS[ocorrencia.status];
      const texto = document.createElement("span");
      texto.textContent = [ocorrencia.titulo, status.rotulo, ocorrencia.endereco].filter(Boolean).join(" · ");
      const marcador = leaflet.circleMarker([ocorrencia.latitude, ocorrencia.longitude], {
        radius: 7,
        color: "#fff",
        weight: 2,
        fillColor: status.cor,
        fillOpacity: 1,
      }).bindTooltip(texto).addTo(marcadores);
      if (aoAbrirOcorrencia) marcador.on("click", () => aoAbrirOcorrencia(ocorrencia.id));
    }

    return () => { marcadores.remove(); };
  }, [mapaWeb, ocorrencias, aoAbrirOcorrencia]);

  return (
    <View style={style}>
      <div
        ref={elemento}
        role="region"
        aria-label={aoMarcar ? "Mapa para marcar o local do reporte" : "Mapa de ocorrências"}
        style={{ position: "absolute", inset: 0, isolation: "isolate" }}
      />
      {erro && <Text accessibilityRole="alert">Não foi possível carregar o mapa.</Text>}
      {falhaImagens && !erro && (
        <View style={styles.centro} pointerEvents="box-none">
          <Pressable
            accessibilityRole="button"
            style={styles.aviso}
            onPress={() => {
              setFalhaImagens(false);
              mapaWeb?.camada.redraw();
            }}
          >
            <Text accessibilityRole="alert">As imagens do mapa não carregaram.</Text>
            <Text style={styles.acao}>Tentar carregar o mapa</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  centro: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, justifyContent: "center", alignItems: "center" },
  aviso: { backgroundColor: "#fff", borderRadius: 12, padding: 14, gap: 4, margin: 12 },
  acao: { color: "#0c6b38", fontWeight: "700" },
});
