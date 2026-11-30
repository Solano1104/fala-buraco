import { auth } from "@/firebase-config";
import { traduzErroFirebase } from "@/constants/erros-firebase";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { useState } from "react";

export function useGoogleAuth() {
  const [entrando, setEntrando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function promptAsync() {
    setEntrando(true);
    setError(null);
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (falha) {
      setError(traduzErroFirebase(falha));
    } finally {
      setEntrando(false);
    }
  }

  return { disponivel: !entrando, promptAsync, error };
}
