import { STATUS } from "@/constants/status";
import type { MapaProps } from "@/types/mapa";
import { useEffect, useRef } from "react";
import MapView, { Marker } from "react-native-maps";

// Centro do Brasil: usado só quando não temos a localização do usuário.
const BRASIL = {
  latitude: -14.235,
  longitude: -51.925,
  latitudeDelta: 30,
  longitudeDelta: 30,
};

/** Mapa nativo (Android/iOS). Na web existe o arquivo mapa-view.web.tsx. */
export function MapaView({ coordenadas, centroAlternativo, ponto, rotuloPonto, aoMarcar, aoAbrirOcorrencia, ocorrencias = [], style }: MapaProps) {
  const mapa = useRef<MapView>(null);
  const centro = coordenadas ?? centroAlternativo;

  useEffect(() => {
    if (centro) mapa.current?.animateToRegion({ ...centro, latitudeDelta: 0.02, longitudeDelta: 0.02 });
  }, [centro]);

  return (
    <MapView
      ref={mapa}
      style={style}
      showsUserLocation={Boolean(coordenadas)}
      showsMyLocationButton={Boolean(coordenadas)}
      onPress={aoMarcar ? (evento) => aoMarcar(evento.nativeEvent.coordinate) : undefined}
      moveOnMarkerPress={!aoMarcar}
      initialRegion={
        centro ? { ...centro, latitudeDelta: 0.02, longitudeDelta: 0.02 } : BRASIL
      }
    >
      {ponto && <Marker coordinate={ponto} title="Local do reporte" description={rotuloPonto} />}
      {ocorrencias.map((o) => (
        <Marker
          key={o.id}
          coordinate={{ latitude: o.latitude, longitude: o.longitude }}
          title={o.titulo}
          description={[STATUS[o.status].rotulo, o.endereco].filter(Boolean).join(" · ")}
          pinColor={STATUS[o.status].cor}
          onCalloutPress={aoAbrirOcorrencia ? () => aoAbrirOcorrencia(o.id) : undefined}
        />
      ))}
    </MapView>
  );
}
