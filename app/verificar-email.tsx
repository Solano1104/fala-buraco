import { traduzErroFirebase } from "@/constants/erros-firebase";
import { auth } from "@/firebase-config";
import { useAuth, useSair } from "@/hooks/use-auth";
import { cores } from "@/styles";
import { router, useLocalSearchParams } from "expo-router";
import { sendEmailVerification } from "firebase/auth";
import { useRef, useState } from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/**
 * Tela de espera: o usuário já tem conta, mas ainda não clicou no link
 * que chegou no e-mail. Enquanto `emailVerified` for false, ele fica aqui.
 */
export default function VerificarEmail() {
  const { user, isReady } = useAuth();
  const { emailPendente, perfilPendente, destino } = useLocalSearchParams<{
    emailPendente?: string;
    perfilPendente?: string;
    destino?: string;
  }>();
  const handleSair = useSair();
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const acaoEmAndamento = useRef(false);

  async function verificar(reenviar: boolean) {
    const conta = auth.currentUser;
    if (!conta || acaoEmAndamento.current) return;
    acaoEmAndamento.current = true;
    setOcupado(true);
    setMensagem(null);
    try {
      if (reenviar) {
        auth.languageCode = "pt-BR";
        await sendEmailVerification(conta);
        setMensagem("E-mail enviado. Confira também a caixa de spam.");
        return;
      }

      await conta.reload();
      if (!conta.emailVerified) {
        setMensagem("O e-mail ainda está pendente. Abra o link de confirmação.");
        return;
      }

      // As regras do Firestore usam a confirmação presente no token.
      await conta.getIdToken(true);
      router.replace(destino === "novo-reporte" ? "/novo-reporte" : "/mapa");
    } catch (e) {
      setMensagem(traduzErroFirebase(e));
    } finally {
      acaoEmAndamento.current = false;
      setOcupado(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.titulo}>Confirme seu e-mail</Text>
      <Text style={styles.texto}>
        Use o link de confirmação do e-mail{"\n"}
        <Text style={styles.email}>{user?.email}</Text>
      </Text>
      <Text style={styles.texto}>
        Abra o e-mail, clique no link e depois volte aqui.
      </Text>

      {(mensagem || emailPendente) && (
        <Text accessibilityRole="alert" style={styles.mensagem}>
          {mensagem ?? "A conta foi criada. Toque em Reenviar e-mail para receber o link."}
        </Text>
      )}
      {perfilPendente && (
        <Text style={styles.mensagem}>Você pode salvar seu nome no perfil após confirmar o e-mail.</Text>
      )}

      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.botao}
        disabled={ocupado || !user}
        onPress={() => void verificar(false)}
      >
        <Text style={styles.textoBotao}>{ocupado ? "Aguarde…" : "Já confirmei"}</Text>
      </TouchableOpacity>

      <TouchableOpacity activeOpacity={0.8} disabled={ocupado || !user} onPress={() => void verificar(true)}>
        <Text style={styles.link}>Reenviar e-mail</Text>
      </TouchableOpacity>
      <TouchableOpacity activeOpacity={0.8} disabled={ocupado || !isReady} onPress={user ? handleSair : () => router.replace("/")}>
        <Text style={styles.link}>{user ? "Usar outra conta" : "Voltar para o login"}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: cores.bgBrancoGelo,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  titulo: {
    color: cores.preto,
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 20,
  },
  texto: {
    color: cores.cinzaEscuro,
    fontSize: 17,
    textAlign: "center",
    marginBottom: 12,
  },
  email: {
    color: cores.preto,
    fontWeight: "700",
  },
  mensagem: {
    color: cores.alerta,
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
    marginVertical: 12,
  },
  botao: {
    backgroundColor: cores.verde,
    width: 300,
    padding: 18,
    alignItems: "center",
    borderRadius: 15,
    marginTop: 12,
  },
  textoBotao: {
    color: cores.branco,
    fontSize: 18,
    fontWeight: "800",
  },
  link: {
    color: cores.verde,
    fontSize: 16,
    fontWeight: "700",
    marginTop: 16,
  },
});
