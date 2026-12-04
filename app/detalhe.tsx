import { MapaView } from "@/components/mapa-view";
import { STATUS } from "@/constants/status";
import { auth } from "@/firebase-config";
import { useAuth } from "@/hooks/use-auth";
import { acompanharConversa, enviarMensagem, LIMITE_MENSAGEM, type MensagemReporte } from "@/services/conversa-reporte";
import { buscarOcorrencia } from "@/services/ocorrencias";
import { cores } from "@/styles";
import type { Ocorrencia } from "@/types/ocorrencia";
import { Link, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const horario = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const dataRegistro = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short" });

export default function Detalhe() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  if (typeof id !== "string" || !id || id.includes("/")) {
    return (
      <View style={styles.estado}>
        <Text>Selecione um reporte para ver a conversa.</Text>
        <Link href="/lista-de-reportes" style={styles.link}>Ver reportes</Link>
      </View>
    );
  }
  return <DetalheReporte key={id} id={id} />;
}

function DetalheReporte({ id }: { id: string }) {
  const { user, isReady } = useAuth();
  const [reporte, setReporte] = useState<Ocorrencia | null | undefined>();
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    buscarOcorrencia(id).then((resultado) => {
      if (ativo) setReporte(resultado);
    }).catch(() => {
      if (ativo) setErro(true);
    });
    return () => { ativo = false; };
  }, [id, tentativa]);

  if (!reporte) {
    return (
      <View style={styles.estado}>
        {erro ? (
          <>
            <Text accessibilityRole="alert">Não foi possível abrir o reporte.</Text>
            <Pressable onPress={() => { setErro(false); setTentativa((atual) => atual + 1); }}>
              <Text style={styles.link}>Tentar novamente</Text>
            </Pressable>
          </>
        ) : reporte === null ? (
          <>
            <Text>Reporte indisponível.</Text>
            <Link href="/lista-de-reportes" style={styles.link}>Ver reportes</Link>
          </>
        ) : <ActivityIndicator color={cores.verde} />}
      </View>
    );
  }

  const status = STATUS[reporte.status];
  return (
    <SafeAreaView style={styles.tela} edges={["left", "right", "bottom"]}>
      <ScrollView style={styles.areaDetalhes} contentContainerStyle={styles.cabecalho}>
        <Text style={styles.titulo}>{reporte.titulo}</Text>
        <MapaView
          coordenadas={null}
          centroAlternativo={reporte}
          ponto={reporte}
          rotuloPonto={reporte.endereco}
          style={styles.mapa}
        />
        <View style={styles.status}>
          <View style={[styles.ponto, { backgroundColor: status.cor }]} />
          <Text>{status.rotulo}</Text>
        </View>
        {reporte.tipo?.trim() && (
          <Text style={styles.descricao}>Categoria · {reporte.tipo.charAt(0).toUpperCase() + reporte.tipo.slice(1)}</Text>
        )}
        {reporte.criadoEm && <Text style={styles.descricao}>Registrado em {dataRegistro.format(reporte.criadoEm)}</Text>}
        {reporte.descricao && <Text style={styles.texto}>{reporte.descricao}</Text>}
        <Text style={styles.descricao}>{reporte.endereco || "Endereço indisponível para este reporte."}</Text>
      </ScrollView>
      {!isReady ? (
        <ActivityIndicator color={cores.verde} />
      ) : user?.emailVerified ? (
        <Conversa key={user.uid} reporteId={id} usuarioId={user.uid} />
      ) : (
        <View style={styles.estado}>
          <Text>Entre com uma conta confirmada para participar da conversa.</Text>
          <Link href={user ? "/verificar-email" : "/"} style={styles.link}>
            {user ? "Confirmar e-mail" : "Entrar"}
          </Link>
        </View>
      )}
    </SafeAreaView>
  );
}

function Conversa({ reporteId, usuarioId }: { reporteId: string; usuarioId: string }) {
  const [mensagens, setMensagens] = useState<MensagemReporte[] | null>(null);
  const [texto, setTexto] = useState("");
  const [erroLeitura, setErroLeitura] = useState("");
  const [erroEnvio, setErroEnvio] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const envio = useRef(false);
  const lista = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    let ativo = true;
    let cancelar: (() => void) | undefined;
    const falhar = (erro: unknown) => {
      if (!ativo) return;
      setErroLeitura((erro as { code?: string })?.code === "permission-denied"
        ? "O Firebase recusou o acesso à conversa."
        : "Não foi possível carregar a conversa.");
    };

    void (async () => {
      const conta = auth.currentUser;
      if (!conta || conta.uid !== usuarioId) return;
      const token = await conta.getIdTokenResult();
      if (token.claims.email_verified !== true) await conta.getIdToken(true);
      if (ativo) cancelar = acompanharConversa(reporteId, setMensagens, falhar);
    })().catch(falhar);
    return () => { ativo = false; cancelar?.(); };
  }, [reporteId, tentativa, usuarioId]);

  async function enviar() {
    if (!texto.trim() || envio.current) return;
    envio.current = true;
    setEnviando(true);
    setErroEnvio(false);
    try {
      await enviarMensagem(reporteId, texto);
      setTexto("");
    } catch {
      setErroEnvio(true);
    } finally {
      envio.current = false;
      setEnviando(false);
    }
  }

  const envioBloqueado = !texto.trim() || enviando || !!erroLeitura || !mensagens;
  return (
    <KeyboardAvoidingView style={styles.conversa} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Text style={styles.subtitulo}>Conversa sobre o reporte</Text>
      {!!erroLeitura && (
        <Pressable onPress={() => { setErroLeitura(""); setTentativa((atual) => atual + 1); }}>
          <Text accessibilityRole="alert" style={styles.erro}>{erroLeitura} Toque para tentar novamente.</Text>
        </Pressable>
      )}
      <ScrollView
        ref={lista}
        style={styles.conversa}
        contentContainerStyle={styles.lista}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => lista.current?.scrollToEnd({ animated: false })}
      >
        {!mensagens && !erroLeitura && <ActivityIndicator color={cores.verde} />}
        {mensagens?.length === 0 && <Text style={styles.descricao}>Se tiver mais detalhes sobre a ocorrência, compartilhe aqui.</Text>}
        {mensagens?.map((mensagem) => {
          const minha = mensagem.autorId === usuarioId;
          return (
            <View key={mensagem.id} style={[styles.mensagem, minha && styles.mensagemPropria]}>
              <Text style={styles.autor}>{minha ? "Você" : mensagem.autorNome}</Text>
              <Text style={styles.texto}>{mensagem.texto}</Text>
              {mensagem.pendente ? (
                <Text style={styles.horario}>Enviando…</Text>
              ) : mensagem.criadoEm && (
                <Text style={styles.horario}>{horario.format(mensagem.criadoEm)}</Text>
              )}
            </View>
          );
        })}
      </ScrollView>
      {erroEnvio && <Text accessibilityRole="alert" style={styles.erro}>A mensagem não foi enviada. Tente novamente.</Text>}
      <View style={styles.compor}>
        <TextInput
          accessibilityLabel="Mensagem"
          placeholder="Escreva uma mensagem"
          placeholderTextColor={cores.cinzaEscuro}
          value={texto}
          onChangeText={setTexto}
          editable={!enviando}
          maxLength={LIMITE_MENSAGEM}
          multiline
          style={styles.campo}
        />
        <Pressable
          accessibilityRole="button"
          disabled={envioBloqueado}
          onPress={() => void enviar()}
          style={[styles.botao, envioBloqueado && styles.desabilitado]}
        >
          <Text style={styles.botaoTexto}>Enviar</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, width: "100%", maxWidth: 860, alignSelf: "center", backgroundColor: cores.bgBrancoGelo },
  estado: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, gap: 12 },
  cabecalho: { padding: 20, gap: 10, backgroundColor: cores.branco },
  areaDetalhes: { flexGrow: 0, flexShrink: 1, maxHeight: "52%" },
  mapa: { height: 180, borderRadius: 12, overflow: "hidden", backgroundColor: "#e8eee8" },
  titulo: { fontSize: 24, color: cores.preto, fontWeight: "800" },
  descricao: { color: cores.cinzaEscuro, fontSize: 14 },
  status: { flexDirection: "row", alignItems: "center", gap: 8 },
  ponto: { width: 10, height: 10, borderRadius: 5 },
  link: { color: cores.verdeEscuro, fontWeight: "700" },
  conversa: { flex: 1 },
  subtitulo: { marginHorizontal: 20, marginTop: 18, marginBottom: 8, color: cores.preto, fontWeight: "800", fontSize: 17 },
  lista: { padding: 20, gap: 10 },
  mensagem: { alignSelf: "flex-start", maxWidth: "85%", padding: 12, gap: 4, backgroundColor: cores.branco, borderRadius: 14 },
  mensagemPropria: { alignSelf: "flex-end", backgroundColor: "#d9efdf" },
  autor: { color: cores.verdeEscuro, fontWeight: "700", fontSize: 12 },
  horario: { color: cores.cinzaEscuro, fontSize: 11, alignSelf: "flex-end" },
  texto: { color: cores.preto, fontSize: 16 },
  erro: { color: "#a32626", marginHorizontal: 20, marginVertical: 6 },
  compor: { flexDirection: "row", alignItems: "flex-end", gap: 8, padding: 12, backgroundColor: cores.branco },
  campo: { flex: 1, minHeight: 44, maxHeight: 120, backgroundColor: cores.bgBrancoGelo, borderRadius: 12, padding: 12, color: cores.preto },
  botao: { minHeight: 44, justifyContent: "center", backgroundColor: cores.verdeEscuro, paddingHorizontal: 16, borderRadius: 12 },
  desabilitado: { opacity: 0.45 },
  botaoTexto: { color: cores.branco, fontWeight: "800" },
});
