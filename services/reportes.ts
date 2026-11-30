import { bancoDeDados } from "@/firebase-config";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";

export type TipoReporte = "buraco" | "calçada" | "iluminação" | "outro";
export const LIMITE_TITULO_REPORTE = 120;
export const LIMITE_DESCRICAO_REPORTE = 1500;

type DadosDoReporte = {
  idNotificante: string;
  titulo: string;
  descricao: string;
  endereco?: string;
  tipo: TipoReporte;
  latitude: number;
  longitude: number;
};

export async function criarReporte(dados: DadosDoReporte): Promise<string> {
  const { endereco, ...reporte } = dados;
  // O Firestore gera o ID e registra a hora no servidor.
  const documento = await addDoc(collection(bancoDeDados, "ocorrencias"), {
    ...reporte,
    titulo: dados.titulo.trim(),
    descricao: dados.descricao.trim() || null,
    ...(endereco?.trim() ? { endereco: endereco.trim() } : {}),
    status: "aberto",
    criadoEm: serverTimestamp(),
  });
  return documento.id;
}
