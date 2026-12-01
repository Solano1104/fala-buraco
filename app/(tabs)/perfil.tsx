import { traduzErroFirebase } from "@/constants/erros-firebase";
import { useAuth, useSair } from "@/hooks/use-auth";
import { ErroFotoPerfil, salvarFotoDoPerfil } from "@/services/foto-perfil";
import { cores } from "@/styles";
import { Feather } from "@react-native-vector-icons/feather";
import { Image } from "expo-image";
import { launchImageLibraryAsync } from "expo-image-picker";
import { Link } from "expo-router";
import { updateProfile, type User } from "firebase/auth";
import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Perfil() {
  const { user, isReady } = useAuth();
  return (
    <SafeAreaView style={styles.tela} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={styles.titulo}>Meu perfil</Text>
        {!isReady ? (
          <ActivityIndicator color={cores.verde} />
        ) : user ? (
          <DadosDoPerfil key={user.uid} usuario={user} />
        ) : (
          <View style={styles.cartao}>
            <Text style={styles.secao}>Você está navegando como visitante</Text>
            <Text style={styles.detalhe}>Entre para criar reportes e participar das conversas.</Text>
            <Link href="/" style={styles.link}>Entrar na minha conta</Link>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function DadosDoPerfil({ usuario }: { usuario: User }) {
  const sair = useSair();
  const [nome, setNome] = useState(usuario.displayName ?? "");
  const [rascunho, setRascunho] = useState(nome);
  const [editando, setEditando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [foto, setFoto] = useState(usuario.photoURL);
  const [trocandoFoto, setTrocandoFoto] = useState(false);
  const [falhaFoto, setFalhaFoto] = useState(false);
  const operacao = useRef(false);
  const acaoFoto = trocandoFoto ? "Processando foto…" : foto ? "Trocar foto" : "Adicionar foto";
  const iniciais = nome.trim().split(/\s+/).slice(0, 2).map((parte) => parte[0]).join("").toUpperCase();
  const dataCriacao = usuario.metadata.creationTime ? new Date(usuario.metadata.creationTime) : null;

  async function executar(acao: () => Promise<void>) {
    if (operacao.current) return;
    operacao.current = true;
    setOcupado(true);
    setErro("");
    try {
      await acao();
    } catch (falha) {
      setErro(traduzErroFirebase(falha));
    } finally {
      operacao.current = false;
      setOcupado(false);
    }
  }

  function salvar() {
    const valor = rascunho.trim();
    if (!valor) {
      setErro("Digite o nome que deseja exibir.");
      return;
    }
    void executar(async () => {
      await updateProfile(usuario, { displayName: valor });
      setNome(valor);
      setEditando(false);
    });
  }

  function escolherFoto() {
    void executar(async () => {
      setTrocandoFoto(true);
      try {
        const resultado = await launchImageLibraryAsync({ mediaTypes: ["images"] });
        if (resultado.canceled) return;
        setFoto(await salvarFotoDoPerfil(usuario, resultado.assets[0]));
        setFalhaFoto(false);
      } catch (falha) {
        setErro(falha instanceof ErroFotoPerfil
          ? falha.message
          : "Não foi possível salvar a foto. Tente novamente ou escolha outra imagem.");
      } finally {
        setTrocandoFoto(false);
      }
    });
  }

  return (
    <>
      <View style={styles.identidade}>
        <View style={styles.avatar}>
          {foto && !falhaFoto ? (
            <Image source={foto} accessibilityLabel="Foto de perfil" contentFit="cover" style={styles.foto} onError={() => setFalhaFoto(true)} />
          ) : iniciais ? (
            <Text style={styles.iniciais}>{iniciais}</Text>
          ) : (
            <Feather name="user" size={31} color={cores.verdeEscuro} />
          )}
        </View>
        <View style={styles.identidadeTexto}>
          <Text style={styles.nome}>{nome || "Sua conta"}</Text>
          <Text style={styles.identidadeDetalhe}>{usuario.email ?? "E-mail indisponível"}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={acaoFoto}
            accessibilityState={{ busy: trocandoFoto, disabled: ocupado }}
            disabled={ocupado}
            onPress={escolherFoto}
            style={styles.botaoFoto}
          >
            <Feather name="image" size={15} color={cores.branco} />
            <Text style={styles.botaoTexto}>{acaoFoto}</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.cartao}>
        <Text accessibilityRole="header" style={styles.secao}>Dados da conta</Text>
        <View style={styles.campo}>
          <Text style={styles.rotulo}>Nome de exibição</Text>
          {editando ? (
            <>
              <TextInput
                accessibilityLabel="Nome de exibição"
                value={rascunho}
                onChangeText={setRascunho}
                maxLength={100}
                editable={!ocupado}
                autoCapitalize="words"
                style={styles.input}
              />
              <View style={styles.acoes}>
                <Pressable accessibilityRole="button" disabled={ocupado} onPress={salvar} style={styles.botao}>
                  <Text style={styles.botaoTexto}>{ocupado ? "Salvando…" : "Salvar nome"}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" disabled={ocupado} onPress={() => { setEditando(false); setErro(""); }}>
                  <Text style={styles.link}>Cancelar</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.linha}>
              <Text style={styles.valor}>{nome || "Sem nome cadastrado"}</Text>
              <Pressable accessibilityRole="button" disabled={ocupado} onPress={() => { setRascunho(nome); setEditando(true); setErro(""); }}>
                <Text style={styles.link}>Editar nome</Text>
              </Pressable>
            </View>
          )}
        </View>
        <View style={styles.campo}>
          <Text style={styles.rotulo}>E-mail</Text>
          <Text style={styles.valor}>{usuario.email ?? "Indisponível"}</Text>
          {usuario.emailVerified ? (
            <View style={styles.confirmado}>
              <Feather name="check-circle" size={15} color={cores.verdeEscuro} />
              <Text style={styles.link}>E-mail confirmado</Text>
            </View>
          ) : (
            <Link href="/verificar-email" style={styles.link}>Confirmar e-mail</Link>
          )}
        </View>
        {dataCriacao && !Number.isNaN(dataCriacao.getTime()) && (
          <View style={styles.campo}>
            <Text style={styles.rotulo}>Conta criada em</Text>
            <Text style={styles.valor}>{dataCriacao.toLocaleDateString("pt-BR")}</Text>
          </View>
        )}
        {!!erro && <Text accessibilityRole="alert" style={styles.erro}>{erro}</Text>}
      </View>
      <View style={styles.rodape}>
        <Link href="/lista-de-reportes" style={styles.link}>Ver reportes da cidade</Link>
        <Pressable accessibilityRole="button" disabled={ocupado} onPress={() => void executar(sair)}>
          <Text style={styles.sair}>Sair da conta</Text>
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.bgBrancoGelo },
  conteudo: { padding: 20, gap: 16, width: "100%", maxWidth: 720, alignSelf: "center" },
  titulo: { color: cores.preto, fontSize: 28, fontWeight: "800" },
  identidade: { flexDirection: "row", alignItems: "center", gap: 16, borderRadius: 20, backgroundColor: "#12472f", padding: 22 },
  identidadeTexto: { flex: 1, gap: 4 },
  avatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: "#ddf1e4", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  foto: { width: "100%", height: "100%" },
  iniciais: { color: cores.verdeEscuro, fontSize: 24, fontWeight: "800" },
  nome: { color: cores.branco, fontWeight: "800", fontSize: 23 },
  identidadeDetalhe: { color: "#d2e9db", fontSize: 14 },
  botaoFoto: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6, paddingVertical: 8 },
  cartao: { backgroundColor: cores.branco, borderRadius: 20, padding: 20, gap: 16 },
  secao: { color: cores.preto, fontSize: 18, fontWeight: "800" },
  campo: { gap: 6, borderTopWidth: 1, borderTopColor: "#e7ece9", paddingTop: 14 },
  rotulo: { color: cores.cinzaEscuro, fontSize: 13, fontWeight: "700" },
  linha: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 },
  valor: { color: cores.preto, fontSize: 16 },
  detalhe: { color: cores.cinzaEscuro },
  confirmado: { flexDirection: "row", alignItems: "center", gap: 5 },
  acoes: { flexDirection: "row", alignItems: "center", gap: 16 },
  input: { borderWidth: 1, borderColor: "#b5c7bb", borderRadius: 10, padding: 10, color: cores.preto },
  link: { color: cores.verdeEscuro, fontWeight: "700" },
  botao: { backgroundColor: cores.verdeEscuro, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  botaoTexto: { color: cores.branco, fontWeight: "700" },
  rodape: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, padding: 4 },
  erro: { color: "#a32626" },
  sair: { color: "#a32626", fontWeight: "700" },
});
