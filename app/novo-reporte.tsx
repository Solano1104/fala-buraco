import { MapaView } from "@/components/mapa-view";
import type { Coordenadas } from "@/context/cidade-context";
import { useAuth } from "@/hooks/use-auth";
import { useCidade } from "@/hooks/use-cidade";
import { buscarEndereco, LIMITE_ENDERECO } from "@/services/enderecos";
import { criarReporte, LIMITE_DESCRICAO_REPORTE, LIMITE_TITULO_REPORTE, type TipoReporte } from "@/services/reportes";
import { cores } from "@/styles";
import { Redirect, useRouter } from "expo-router";
import type { User } from "firebase/auth";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const tipos: { valor: TipoReporte; rotulo: string }[] = [
  { valor: "buraco", rotulo: "Buraco" },
  { valor: "calçada", rotulo: "Calçada" },
  { valor: "iluminação", rotulo: "Iluminação" },
  { valor: "outro", rotulo: "Outro" },
];

const SINOP: Coordenadas = { latitude: -11.8604, longitude: -55.5091 };

export default function NovoReporte() {
  const { user: usuario, isReady } = useAuth();
  if (!isReady) return <ActivityIndicator color={cores.verde} />;
  if (!usuario) return <Redirect href="/" />;

  return <AcessoNovoReporte key={usuario.uid} usuario={usuario} />;
}

const confirmarParaReportar = { pathname: "/verificar-email", params: { destino: "novo-reporte" } } as const;

function AcessoNovoReporte({ usuario }: { usuario: User }) {
  const [estado, setEstado] = useState<"verificando" | "liberado" | "pendente" | "erro">(
    "verificando",
  );

  useEffect(() => {
    if (estado !== "verificando") return;

    let ativo = true;
    void (async () => {
      try {
        if (!usuario.emailVerified) await usuario.reload();
        if (!ativo) return;
        if (usuario.emailVerified) {
          const token = await usuario.getIdTokenResult();
          if (token.claims.email_verified !== true) await usuario.getIdToken(true);
        }
        if (ativo) setEstado(usuario.emailVerified ? "liberado" : "pendente");
      } catch {
        if (ativo) setEstado("erro");
      }
    })();
    return () => { ativo = false; };
  }, [estado, usuario]);

  if (estado === "verificando") return <ActivityIndicator accessibilityLabel="Verificando a conta" color={cores.verde} />;
  if (estado === "pendente") return <Redirect href={confirmarParaReportar} />;
  if (estado === "erro") {
    return (
      <View style={estilos.conteudo}>
        <Text accessibilityRole="alert" style={estilos.erro}>Não foi possível verificar sua conta. Confira sua conexão.</Text>
        <Pressable accessibilityRole="button" onPress={() => setEstado("verificando")} style={estilos.botao}>
          <Text style={estilos.textoBotao}>Tentar novamente</Text>
        </Pressable>
      </View>
    );
  }

  return <FormularioNovoReporte usuario={usuario} />;
}

function FormularioNovoReporte({ usuario }: { usuario: User }) {
  const roteador = useRouter();
  const { coordenadas, status, atualizar } = useCidade();
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [tipo, setTipo] = useState<TipoReporte>("buraco");
  const [ponto, setPonto] = useState<Coordenadas | null>(null);
  const [enderecoManual, setEnderecoManual] = useState<string | null>(null);
  const [consulta, setConsulta] = useState<{ ponto: Coordenadas; endereco: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState("");
  const envioEmAndamento = useRef(false);
  const marcar = useCallback((local: Coordenadas) => {
    if (envioEmAndamento.current) return;
    setPonto(local);
    setEnderecoManual(null);
    setErro("");
  }, []);

  useEffect(() => {
    if (!ponto) return;
    let ativa = true;
    const espera = setTimeout(() => {
      buscarEndereco(ponto).then((endereco) => {
        if (ativa) setConsulta({ ponto, endereco });
      }).catch(() => {
        if (ativa) setConsulta({ ponto, endereco: "" });
      });
    }, 1150);
    return () => { ativa = false; clearTimeout(espera); };
  }, [ponto]);

  const endereco = enderecoManual ?? (consulta?.ponto === ponto ? consulta?.endereco ?? "" : "");
  const buscandoEndereco = Boolean(ponto && consulta?.ponto !== ponto && enderecoManual === null);

  function voltar() {
    if (roteador.canGoBack()) {
      roteador.back();
    } else {
      roteador.replace("/");
    }
  }

  async function enviar() {
    if (envioEmAndamento.current || enviado) return;
    if (!titulo.trim()) {
      setErro("Informe um título para o reporte.");
      return;
    }
    if (!usuario.emailVerified) {
      roteador.replace(confirmarParaReportar);
      return;
    }
    if (!ponto) {
      setErro("Marque no mapa o local da ocorrência.");
      return;
    }

    // A trava também cobre toques repetidos antes de o botão ser desativado na tela.
    envioEmAndamento.current = true;
    setEnviando(true);
    setErro("");
    try {
      await criarReporte({ idNotificante: usuario.uid, titulo, descricao, tipo, endereco, ...ponto });
      setEnviado(true);
    } catch (falha) {
      console.warn("Falha ao gravar o reporte", falha);
      setErro("Não foi possível enviar o reporte. Tente novamente.");
    } finally {
      setEnviando(false);
      envioEmAndamento.current = false;
    }
  }

  return (
    <SafeAreaView style={estilos.tela} edges={["left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
        <Text style={estilos.titulo}>Novo reporte</Text>
        {enviado ? (
          <>
            <Text accessibilityRole="alert">Reporte enviado. Obrigado por ajudar a cidade!</Text>
            <Pressable accessibilityRole="button" style={estilos.botao} onPress={voltar}>
              <Text style={estilos.textoBotao}>Voltar</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={estilos.rotulo}>Título</Text>
            <TextInput
              accessibilityLabel="Título do reporte"
              style={estilos.campo}
              placeholder="Ex.: Buraco na Rua das Palmeiras"
              value={titulo}
              onChangeText={setTitulo}
              maxLength={LIMITE_TITULO_REPORTE}
              editable={!enviando}
            />
            <Text style={estilos.rotulo}>Descrição (opcional)</Text>
            <TextInput
              accessibilityLabel="Descrição do reporte"
              style={[estilos.campo, estilos.descricao]}
              placeholder="Descreva o problema"
              value={descricao}
              onChangeText={setDescricao}
              maxLength={LIMITE_DESCRICAO_REPORTE}
              multiline
              editable={!enviando}
            />
            <Text style={estilos.rotulo}>Tipo de ocorrência</Text>
            <View style={estilos.tipos} accessibilityRole="radiogroup">
              {tipos.map(({ valor, rotulo }) => (
                <Pressable
                  key={valor}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: tipo === valor, disabled: enviando }}
                  disabled={enviando}
                  style={[estilos.tipo, tipo === valor && estilos.tipoSelecionado]}
                  onPress={() => setTipo(valor)}
                >
                  <Text style={tipo === valor ? estilos.textoBotao : estilos.rotulo}>{rotulo}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={estilos.rotulo}>Local da ocorrência</Text>
            <Text style={estilos.ajuda}>Toque no mapa onde o problema aconteceu.</Text>
            <MapaView
              coordenadas={coordenadas}
              centroAlternativo={SINOP}
              ponto={ponto}
              rotuloPonto={endereco.trim() || "Local do reporte"}
              aoMarcar={marcar}
              style={estilos.mapa}
            />
            {coordenadas ? (
              <Pressable accessibilityRole="button" disabled={enviando} onPress={() => marcar(coordenadas)}>
                <Text style={estilos.link}>Marcar minha localização</Text>
              </Pressable>
            ) : status !== "carregando" && (
              <Pressable accessibilityRole="button" disabled={enviando} onPress={() => void atualizar()}>
                <Text style={estilos.link}>Tentar localizar minha região</Text>
              </Pressable>
            )}
            {ponto && (
              <>
                <Text style={estilos.rotulo}>Endereço da ocorrência</Text>
                <TextInput
                  accessibilityLabel="Endereço da ocorrência"
                  style={estilos.campo}
                  placeholder={buscandoEndereco ? "Buscando endereço…" : "Digite a rua, número ou referência"}
                  value={endereco}
                  onChangeText={setEnderecoManual}
                  maxLength={LIMITE_ENDERECO}
                  editable={!enviando}
                />
                {!buscandoEndereco && !endereco && (
                  <Text style={estilos.ajuda}>Você pode informar o endereço manualmente. O ponto marcado já identifica o local.</Text>
                )}
              </>
            )}
            {!!erro && <Text accessibilityRole="alert" style={estilos.erro}>{erro}</Text>}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: enviando || buscandoEndereco, busy: enviando }}
              style={[estilos.botao, (enviando || buscandoEndereco) && estilos.desativado]}
              onPress={enviar}
              disabled={enviando || buscandoEndereco}
            >
              {enviando && <ActivityIndicator color={cores.branco} />}
              <Text style={estilos.textoBotao}>{enviando ? "Enviando…" : "Enviar reporte"}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={voltar} disabled={enviando}>
              <Text style={estilos.cancelar}>Cancelar</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.bgBrancoGelo },
  conteudo: { padding: 20, gap: 12 },
  titulo: { fontSize: 22, fontWeight: "700", color: cores.preto },
  rotulo: { fontSize: 15, fontWeight: "600", color: cores.preto },
  ajuda: { color: cores.cinzaEscuro },
  link: { color: cores.verdeEscuro, fontWeight: "700", paddingVertical: 6 },
  mapa: { height: 300, borderRadius: 14, overflow: "hidden", backgroundColor: "#e8eee8" },
  campo: { backgroundColor: cores.branco, borderRadius: 12, padding: 14, fontSize: 15, color: cores.preto },
  descricao: { minHeight: 100, textAlignVertical: "top" },
  tipos: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tipo: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: cores.branco },
  tipoSelecionado: { backgroundColor: cores.verde },
  botao: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    backgroundColor: cores.verde,
    borderRadius: 12,
    padding: 16,
  },
  desativado: { opacity: 0.75 },
  textoBotao: { color: cores.branco, fontWeight: "700", fontSize: 16 },
  cancelar: { textAlign: "center", color: cores.cinzaEscuro, padding: 8 },
  erro: { color: "#a42626" },
});
