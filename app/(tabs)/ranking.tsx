import { useAuth } from "@/hooks/use-auth";
import { useListaEmTempoReal } from "@/hooks/use-lista-em-tempo-real";
import { acompanharRanking, LIMITE_RANKING } from "@/services/ocorrencias";
import { cores } from "@/styles";
import { abas } from "@/styles/abas-reportes";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function codigoParticipante(id: string) {
  let hash = 0;
  for (const letra of id) hash = (Math.imul(31, hash) + letra.charCodeAt(0)) | 0;
  return (hash >>> 0).toString(36).toUpperCase();
}

export default function Ranking() {
  const { user } = useAuth();
  const { lista, erro, atualizar } = useListaEmTempoReal(acompanharRanking);

  return (
    <SafeAreaView style={abas.tela} edges={["top"]}>
      <ScrollView contentContainerStyle={abas.conteudo}>
        <Text accessibilityRole="header" style={abas.titulo}>Ranking</Text>
        <Text style={abas.texto}>Participação nos últimos {LIMITE_RANKING} reportes.</Text>
        {erro && (
          <Pressable accessibilityRole="button" onPress={atualizar}>
            <Text accessibilityRole="alert" style={abas.erro}>Falha ao carregar o ranking. Toque para tentar novamente.</Text>
          </Pressable>
        )}
        {!lista && !erro && <ActivityIndicator color={cores.verde} />}
        {lista?.length === 0 && <Text style={abas.texto}>O ranking aparece assim que houver reportes com participantes.</Text>}
        {lista?.map(({ id, total }, indice) => (
          <View key={id} style={[abas.cartao, styles.linha, id === user?.uid && styles.proprio]}>
            <Text style={styles.posicao}>{indice + 1}º</Text>
            <Text style={[abas.nome, styles.nome]}>{id === user?.uid ? "Você" : `Participante ${codigoParticipante(id)}`}</Text>
            <Text style={abas.texto}>{total} {total === 1 ? "reporte" : "reportes"}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: "row", alignItems: "center", gap: 12 },
  proprio: { backgroundColor: "#e2f2e8" },
  posicao: { fontWeight: "800", fontSize: 19, color: cores.verdeEscuro },
  nome: { flex: 1 },
});
