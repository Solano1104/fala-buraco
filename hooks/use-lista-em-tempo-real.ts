import { useIsFocused } from "expo-router";
import { useEffect, useState } from "react";

type Inscrever<T> = (atualizar: (lista: T[]) => void, falhar: () => void) => () => void;

export function useListaEmTempoReal<T>(inscrever: Inscrever<T>) {
  const [lista, setLista] = useState<T[] | null>(null);
  const [erro, setErro] = useState(false);
  const emFoco = useIsFocused();
  const [versao, setVersao] = useState(0);
  function atualizar() {
    setErro(false);
    setVersao((valor) => valor + 1);
  }

  useEffect(() => {
    if (!emFoco) return;
    return inscrever((dados) => { setLista(dados); setErro(false); }, () => setErro(true));
  }, [emFoco, inscrever, versao]);

  return { lista, erro, atualizar };
}
