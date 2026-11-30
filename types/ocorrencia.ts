export type StatusOcorrencia = "aberto" | "em_execucao" | "resolvido";

export type Ocorrencia = {
  id: string;
  titulo: string;
  descricao?: string;
  endereco?: string;
  tipo?: string;
  criadoEm?: Date;
  status: StatusOcorrencia;
  latitude: number;
  longitude: number;
};
