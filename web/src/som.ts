// O toque da campainha, feito na hora pelo navegador (sem arquivo de áudio).
let ctx: AudioContext | null = null;
const CHAVE = 'prontus-som';
export const somLigado = () => { try { return localStorage.getItem(CHAVE) !== 'nao'; } catch { return true; } };
export const mudarSom = (ligado: boolean) => { try { localStorage.setItem(CHAVE, ligado ? 'sim' : 'nao'); } catch { /* fica só nesta visita */ } };

/** O atraso, em segundos, deixa o som sair na hora em que a campainha da tela bate. */
export function tocarCampainha(atraso = 0) {
  if (!somLigado()) return;
  try {
    ctx ??= new AudioContext();
    const inicio = ctx.currentTime + atraso;
    // Parciais de um sino pequeno: a principal e as que dão o brilho do metal.
    for (const [freq, volume, dura] of [[2093, 0.16, 1.5], [4210, 0.07, 0.9], [6480, 0.035, 0.5]] as const) {
      const som = ctx.createOscillator(); const ganho = ctx.createGain();
      som.frequency.value = freq;
      ganho.gain.setValueAtTime(0.0001, inicio);
      ganho.gain.exponentialRampToValueAtTime(volume, inicio + 0.004);
      ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + dura);
      som.connect(ganho).connect(ctx.destination);
      som.start(inicio); som.stop(inicio + dura);
    }
  } catch { /* navegador sem áudio: segue em silêncio */ }
}
