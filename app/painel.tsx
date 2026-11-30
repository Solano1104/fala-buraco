import { STATUS } from "@/constants/status";
import { contarOcorrenciasPorStatus } from "@/services/ocorrencias";
import { cores } from "@/styles";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Contagens = Awaited<ReturnType<typeof contarOcorrenciasPorStatus>>;

export default function Painel() {
  const [contagens, setContagens] = useState<Contagens | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);
  const [consulta, setConsulta] = useState(0);

  useEffect(() => {
    let ativo = true;
    contarOcorrenciasPorStatus().then((resultado) => {
      if (ativo) setContagens(resultado);
    }).catch(() => {
      if (ativo) setErro(true);
    }).finally(() => {
      if (ativo) setCarregando(false);
    });
    return () => { ativo = false; };
  }, [consulta]);

  const total = contagens?.reduce((soma, item) => soma + item.quantidade, 0) ?? 0;

  return (
    <SafeAreaView style={styles.tela} edges={["left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.cabecalho}>
          <View style={styles.resumo}>
            <Text style={styles.titulo}>Panorama dos reportes</Text>
            <Text style={styles.texto}>Contagem do Firestore por situação.</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={carregando}
            onPress={() => {
              setErro(false);
              setCarregando(true);
              setConsulta((atual) => atual + 1);
            }}
          >
            <Text style={styles.acao}>{carregando ? "Atualizando…" : "Atualizar"}</Text>
          </Pressable>
        </View>
        {erro && <Text accessibilityRole="alert" style={styles.erro}>Não foi possível atualizar as contagens.</Text>}
        {carregando && !contagens && <ActivityIndicator color={cores.verde} />}
        {contagens && (
          <View style={styles.painel}>
            <Text style={styles.total}>{total.toLocaleString("pt-BR")}</Text>
            <Text style={styles.texto}>Reportes nos status abaixo</Text>
            <View style={styles.situacoes}>
              {contagens.map(({ status, quantidade }) => (
                <View style={styles.situacao} key={status}>
                  <View style={styles.linha}>
                    <Text style={styles.rotulo}>{STATUS[status].rotulo}</Text>
                    <Text style={styles.rotulo}>{quantidade.toLocaleString("pt-BR")}</Text>
                  </View>
                  <View style={styles.trilha}>
                    <View style={{
                      width: `${total > 0 ? 100 * quantidade / total : 0}%`,
                      height: "100%",
                      backgroundColor: STATUS[status].cor,
                    }} />
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.bgBrancoGelo },
  conteudo: { width: "100%", maxWidth: 760, alignSelf: "center", padding: 20, gap: 20 },
  cabecalho: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 },
  resumo: { gap: 4 },
  titulo: { color: cores.preto, fontSize: 25, fontWeight: "800" },
  texto: { color: cores.cinzaEscuro, fontSize: 15 },
  acao: { color: cores.verdeEscuro, fontWeight: "700", paddingVertical: 8 },
  painel: { backgroundColor: cores.branco, borderRadius: 18, padding: 24, gap: 6 },
  total: { color: cores.verdeEscuro, fontSize: 44, fontWeight: "800" },
  situacoes: { marginTop: 16, gap: 14 },
  situacao: { gap: 6 },
  linha: { flexDirection: "row", justifyContent: "space-between" },
  rotulo: { color: cores.preto, fontWeight: "700" },
  trilha: { height: 8, backgroundColor: cores.bgBrancoGelo, borderRadius: 8, overflow: "hidden" },
  erro: { color: "#a32626" },
});
