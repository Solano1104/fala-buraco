import { cores } from "@/styles";
import { StyleSheet } from "react-native";

export const abas = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.bgBrancoGelo },
  conteudo: { width: "100%", maxWidth: 720, alignSelf: "center", padding: 20, gap: 12 },
  titulo: { fontSize: 28, fontWeight: "800", color: cores.preto },
  texto: { fontSize: 15, color: cores.cinzaEscuro },
  nome: { fontSize: 16, fontWeight: "700", color: cores.preto },
  link: { fontWeight: "700", color: cores.verdeEscuro, paddingVertical: 6 },
  cartao: { backgroundColor: cores.branco, borderRadius: 14, padding: 16, gap: 6 },
  erro: { color: "#a32626" },
});
