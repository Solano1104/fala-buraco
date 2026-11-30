import type { Coordenadas } from "@/context/cidade-context";
import type { Ocorrencia } from "@/types/ocorrencia";
import type { StyleProp, ViewStyle } from "react-native";

export type MapaProps = {
  coordenadas: Coordenadas | null;
  centroAlternativo?: Coordenadas;
  ponto?: Coordenadas | null;
  rotuloPonto?: string;
  aoMarcar?: (ponto: Coordenadas) => void;
  aoAbrirOcorrencia?: (id: string) => void;
  ocorrencias?: Ocorrencia[];
  style?: StyleProp<ViewStyle>;
};
