import { STATUS } from "@/constants/status";
import { useAuth } from "@/hooks/use-auth";
import { useListaEmTempoReal } from "@/hooks/use-lista-em-tempo-real";
import { acompanharMeusReportes } from "@/services/ocorrencias";
import { cores } from "@/styles";
import { abas } from "@/styles/abas-reportes";
import type { Ocorrencia } from "@/types/ocorrencia";
import { Link } from "expo-router";
import { useCallback } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Notificacoes() {
  const { isReady, user } = useAuth();
  return (
    <SafeAreaView style={abas.tela} edges={["top"]}>
      {user ? <Atualizacoes key={user.uid} usuarioId={user.uid} /> : (
        <ScrollView contentContainerStyle={abas.conteudo}>
          <Text accessibilityRole="header" style={abas.titulo}>Notificações</Text>
          {isReady ? (
            <>
              <Text style={abas.texto}>Entre para acompanhar o andamento dos seus reportes.</Text>
              <Link href="/" style={abas.link}>Entrar</Link>
            </>
          ) : <ActivityIndicator color={cores.verde} />}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Atualizacoes({ usuarioId }: { usuarioId: string }) {
  const inscrever = useCallback((receber: (itens: Ocorrencia[]) => void, falhar: () => void) =>
    acompanharMeusReportes(usuarioId, receber, falhar), [usuarioId]);
  const { lista, erro, atualizar } = useListaEmTempoReal(inscrever);

  return (
    <FlatList
      contentContainerStyle={abas.conteudo}
      data={lista ?? []}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <>
          <Text accessibilityRole="header" style={abas.titulo}>Notificações</Text>
          <Text style={abas.texto}>Acompanhe o status dos seus reportes em tempo real.</Text>
          {erro && (
            <Pressable accessibilityRole="button" onPress={atualizar}>
              <Text accessibilityRole="alert" style={abas.erro}>Falha ao carregar as notificações. Toque para tentar novamente.</Text>
            </Pressable>
          )}
        </>
      }
      ListEmptyComponent={erro ? undefined : (lista
        ? <Text style={abas.texto}>Você ainda não tem reportes para acompanhar.</Text>
        : <ActivityIndicator color={cores.verde} />)}
      renderItem={({ item }) => (
        <Link href={{ pathname: "/detalhe", params: { id: item.id } }} asChild>
          <Pressable accessibilityRole="link" style={abas.cartao}>
            <Text style={abas.nome}>{item.titulo}</Text>
            <Text style={abas.texto}>{item.status === "aberto" ? "Reporte recebido" : STATUS[item.status].rotulo}</Text>
            <Text style={abas.link}>Ver detalhes da ocorrência</Text>
          </Pressable>
        </Link>
      )}
    />
  );
}
