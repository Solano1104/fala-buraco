import type { Coordenadas } from "@/context/cidade-context";
import { Platform } from "react-native";

export const LIMITE_ENDERECO = 300;

const endpoint = process.env.EXPO_PUBLIC_GEOCODIFICADOR_REVERSO ||
  "https://nominatim.openstreetmap.org/reverse";
const cache = new Map<string, string>();
let proximaConsulta = 0;

export async function buscarEndereco(ponto: Coordenadas): Promise<string> {
  const lat = ponto.latitude.toFixed(5);
  const lon = ponto.longitude.toFixed(5);
  const chave = `${lat},${lon}`;
  const salvo = cache.get(chave);
  if (salvo) return salvo;

  if (Date.now() < proximaConsulta) throw new Error("Aguarde antes de consultar outro endereço.");
  proximaConsulta = Date.now() + 1100;
  const url = new URL(endpoint);
  url.searchParams.set("lat", lat);
  url.searchParams.set("lon", lon);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("layer", "address");
  url.searchParams.set("accept-language", "pt-BR");

  const controle = new AbortController();
  const tempo = setTimeout(() => controle.abort(), 8000);
  try {
    const resposta = await fetch(url.toString(), {
      signal: controle.signal,
      headers: Platform.OS === "web" ? undefined : {
        "User-Agent": "FalaCidade/1.0 (https://github.com/Solano1104/fala-buraco)",
      },
    });
    if (!resposta.ok) throw new Error("Endereço indisponível.");
    const dados = await resposta.json();
    const endereco = typeof dados.display_name === "string"
      ? dados.display_name.trim().slice(0, LIMITE_ENDERECO)
      : "";
    if (!endereco) throw new Error("Endereço indisponível.");
    if (cache.size >= 100) cache.clear();
    cache.set(chave, endereco);
    return endereco;
  } finally {
    clearTimeout(tempo);
  }
}
