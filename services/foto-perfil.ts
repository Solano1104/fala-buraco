import { armazenamento, auth } from "@/firebase-config";
import { randomUUID } from "expo-crypto";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { ImagePickerAsset } from "expo-image-picker";
import { updateProfile, type User } from "firebase/auth";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";

const TAMANHO = 512;
const LIMITE_ORIGINAL = 25 * 1024 * 1024;
export class ErroFotoPerfil extends Error {}

function lerFoto(uri: string): Promise<Blob & { close?: () => void }> {
  return new Promise((resolve, reject) => {
    const pedido = new XMLHttpRequest();
    const falhar = () => reject(new ErroFotoPerfil("Não foi possível ler a imagem escolhida."));
    pedido.open("GET", uri);
    // Um Blob do próprio React Native evita converter o arquivo em ArrayBuffer no upload.
    pedido.responseType = "blob";
    pedido.onload = () => {
      if (pedido.response && (pedido.status === 0 || pedido.status === 200)) resolve(pedido.response);
      else falhar();
    };
    pedido.onerror = falhar;
    pedido.ontimeout = falhar;
    pedido.timeout = 10000;
    pedido.send();
  });
}

export async function salvarFotoDoPerfil(usuario: User, arquivo: ImagePickerAsset) {
  if (arquivo.fileSize && arquivo.fileSize > LIMITE_ORIGINAL) {
    throw new ErroFotoPerfil("Escolha uma foto de até 25 MB.");
  }
  const imagem = ImageManipulator.manipulate(arquivo.uri);
  if (Math.max(arquivo.width, arquivo.height) > TAMANHO) {
    imagem.resize(arquivo.width >= arquivo.height ? { width: TAMANHO } : { height: TAMANHO });
  }
  const renderizada = await imagem.renderAsync();
  const foto = await renderizada.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  if (auth.currentUser?.uid !== usuario.uid) throw new ErroFotoPerfil("Entre novamente para salvar a foto.");

  const pasta = `fotos-perfil/${usuario.uid}/`;
  const destino = ref(armazenamento, `${pasta}${randomUUID()}.jpg`);
  const anterior = usuario.photoURL;
  const conteudo = await lerFoto(foto.uri);
  try {
    await uploadBytes(destino, conteudo, { contentType: "image/jpeg" });
  } finally {
    conteudo.close?.();
  }
  const url = await getDownloadURL(destino);
  await updateProfile(usuario, { photoURL: url });

  if (anterior) {
    try {
      const antiga = ref(armazenamento, anterior);
      if (antiga.bucket === destino.bucket && antiga.fullPath.startsWith(pasta)) {
        void deleteObject(antiga).catch(() => {});
      }
    } catch {
      // A conta já aponta para a foto nova, mesmo se a limpeza falhar.
    }
  }
  return url;
}
