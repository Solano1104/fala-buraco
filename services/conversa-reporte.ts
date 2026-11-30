import { auth, bancoDeDados } from "@/firebase-config";
import { addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp, Timestamp } from "firebase/firestore";

export const LIMITE_MENSAGEM = 500;

export type MensagemReporte = {
  id: string;
  autorId: string;
  autorNome: string;
  texto: string;
  criadoEm?: Date;
  pendente: boolean;
};

function mensagensDoReporte(reporteId: string) {
  return collection(bancoDeDados, "ocorrencias", reporteId, "mensagens");
}

export function acompanharConversa(
  reporteId: string,
  aoAtualizar: (mensagens: MensagemReporte[]) => void,
  aoFalhar: (falha: Error) => void,
) {
  const ultimas = query(mensagensDoReporte(reporteId), orderBy("criadoEm", "desc"), limit(50));
  return onSnapshot(ultimas, { includeMetadataChanges: true }, (resultado) => {
    const mensagens = resultado.docs.flatMap((documento) => {
      const { autorId, autorNome, texto, criadoEm } = documento.data();
      if (typeof autorId !== "string" || typeof autorNome !== "string" || typeof texto !== "string") return [];
      return [{
        id: documento.id,
        autorId,
        autorNome,
        texto,
        criadoEm: criadoEm instanceof Timestamp ? criadoEm.toDate() : undefined,
        pendente: documento.metadata.hasPendingWrites,
      }];
    });
    aoAtualizar(mensagens.reverse());
  }, aoFalhar);
}

export async function enviarMensagem(reporteId: string, texto: string) {
  const usuario = auth.currentUser;
  const mensagem = texto.trim();
  if (!usuario?.emailVerified) throw new Error("Confirme seu e-mail para enviar mensagens.");
  if (!mensagem || mensagem.length > LIMITE_MENSAGEM) throw new Error("Mensagem inválida.");
  const { claims } = await usuario.getIdTokenResult();
  const nome = claims.name;
  await addDoc(mensagensDoReporte(reporteId), {
    autorId: usuario.uid,
    autorNome: typeof nome === "string" && nome.length > 0 && nome.length <= 100 ? nome : "Cidadão",
    texto: mensagem,
    criadoEm: serverTimestamp(),
  });
}
