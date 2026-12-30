export interface CutHistoryItem {
  value: string;
  date: string;
  timestamp: number;
}

export interface Observation {
  id: string;
  text: string;
  timestamp: number;
  date: string; // Data formatada salva no registro
}

export interface Product {
  id: string;
  name: string; // Produto
  image?: string; // Imagem opcional para a lista
  speed?: string; // Velocidade (Legado)
  nominalSpeed?: string; // Velocidade Nominal
  maxSpeed?: string; // Velocidade Máxima Rodou
  repetition?: string; // Repetição
  chagrim?: string; // Chagrim (sim/não)
  paperType?: string; // Metal ou Couché
  paperWidth?: string; // Largura do papel (1085 / 1065)
  perimeter?: string; // Perimetro
  cut?: string; // Corte
  cutHistory?: CutHistoryItem[]; // Historico de cortes
  alignment?: string; // Alinhamento / abertura calculada (Mais Fechado/Fechado/Aberto/Mais Aberto)
  alignmentAngle?: number; // Ângulo exato da engrenagem P1 (0° a 360°)
  cutSensorLight?: string; // Luz do sensor de corte (multi-seleção: BRANCA, AZUL, VERMELHA, VERDE)
  observations?: Observation[]; // Múltiplas observações com timestamp
  createdAt: number;
  updatedAt: number;
}
