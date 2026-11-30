import { STATUS } from "@/constants/status";
import { bancoDeDados } from "@/firebase-config";
import type { Ocorrencia, StatusOcorrencia } from "@/types/ocorrencia";
import { collection, doc, getCountFromServer, getDoc, getDocs, limit, onSnapshot, orderBy, query, Timestamp, where } from "firebase/firestore";

function lerOcorrencia(id: string, dados: Record<string, unknown>): Ocorrencia | null {
  const { titulo, descricao, endereco, tipo, status, latitude, longitude, criadoEm } = dados;
  if (typeof titulo !== "string" ||
    (status !== "aberto" && status !== "em_execucao" && status !== "resolvido") ||
    typeof latitude !== "number" || !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
    typeof longitude !== "number" || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    return null;
  }

  return {
    id,
    titulo,
    descricao: typeof descricao === "string" ? descricao : undefined,
    endereco: typeof endereco === "string" ? endereco : undefined,
    tipo: typeof tipo === "string" ? tipo : undefined,
    status,
    latitude,
    longitude,
    criadoEm: criadoEm instanceof Timestamp ? criadoEm.toDate() : undefined,
  };
}

export async function buscarOcorrencias(): Promise<Ocorrencia[]> {
  // A consulta busca no máximo 50 documentos, já na ordem da lista.
  const consulta = query(collection(bancoDeDados, "ocorrencias"), orderBy("criadoEm", "desc"), limit(50));
  const resultado = await getDocs(consulta);

  return resultado.docs.flatMap((documento) => {
    const ocorrencia = lerOcorrencia(documento.id, documento.data());
    return ocorrencia ? [ocorrencia] : [];
  });
}

export async function buscarOcorrencia(id: string): Promise<Ocorrencia | null> {
  if (!id || id.includes("/")) return null;
  const documento = await getDoc(doc(bancoDeDados, "ocorrencias", id));
  return documento.exists() ? lerOcorrencia(documento.id, documento.data()) : null;
}

export const LIMITE_RANKING = 100;

export function acompanharRanking(atualizar: (ranking: { id: string; total: number }[]) => void, falhar: (erro: Error) => void) {
  const recentes = query(collection(bancoDeDados, "ocorrencias"), orderBy("criadoEm", "desc"), limit(LIMITE_RANKING));
  return onSnapshot(recentes, (resultado) => {
    const totais = new Map<string, number>();
    for (const documento of resultado.docs) {
      const autor = documento.get("idNotificante");
      if (typeof autor !== "string" || !autor.trim()) continue;
      totais.set(autor, (totais.get(autor) ?? 0) + 1);
    }
    atualizar(Array.from(totais, ([id, total]) => ({ id, total }))
      .sort((a, b) => b.total - a.total || a.id.localeCompare(b.id)));
  }, falhar);
}

export function acompanharMeusReportes(
  usuarioId: string,
  atualizar: (reportes: Ocorrencia[]) => void,
  falhar: (erro: Error) => void,
) {
  const meus = query(collection(bancoDeDados, "ocorrencias"), where("idNotificante", "==", usuarioId));
  return onSnapshot(meus, (resultado) => {
    const registros = resultado.docs.flatMap((documento) => {
      const ocorrencia = lerOcorrencia(documento.id, documento.data({ serverTimestamps: "estimate" }));
      return ocorrencia ? [ocorrencia] : [];
    });
    atualizar(registros.sort((a, b) => (b.criadoEm?.getTime() ?? 0) - (a.criadoEm?.getTime() ?? 0)));
  }, falhar);
}

export async function contarOcorrenciasPorStatus() {
  const registros = collection(bancoDeDados, "ocorrencias");
  const etapas = Object.keys(STATUS) as StatusOcorrencia[];
  return Promise.all(etapas.map(async (status) => {
    const resultado = await getCountFromServer(query(registros, where("status", "==", status)));
    return { status, quantidade: resultado.data().count };
  }));
}
