/**
 * Analizador de audio offline para extraer BPM, beatMap y envolvente
 * Usa Web Audio API's OfflineAudioContext para análisis sin reproducir
 */

/**
 * Resultado del análisis de audio
 */
export interface AudioAnalysisResult {
  bpm: number;
  beatMap: number[];  // timestamps en ms
  durationMs: number;
  peakEnv: number[];  // envolvente de amplitud (normalizada 0-1)
}

/**
 * Analiza una pista de audio a partir de su URL
 * @param url URL de la pista (puede ser blob:// o https://)
 * @returns Promesa con los datos de análisis
 */
export async function analyzeTrackFromUrl(url: string): Promise<AudioAnalysisResult> {
  try {
    // 1. Descargar audio como ArrayBuffer
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    
    // 2. Decodificar audio
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    
    // 3. Preparar OfflineAudioContext para análisis
    const offlineCtx = new OfflineAudioContext(
      1, // mono
      audioBuffer.length, 
      audioBuffer.sampleRate
    );
    
    // 4. Convertir a mono si es estéreo
    const monoBuffer = convertToMono(audioBuffer);
    
    // 5. Crear fuente desde el buffer
    const source = offlineCtx.createBufferSource();
    source.buffer = monoBuffer;
    
    // 6. Configurar análisis
    const analyser = offlineCtx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.3;
    
    // 7. Filtro pasabanda para mejorar detección de beats (50-200Hz)
    const bpFilter = offlineCtx.createBiquadFilter();
    bpFilter.type = 'bandpass';
    bpFilter.frequency.value = 120; // Centro en 120Hz
    bpFilter.Q.value = 1.0; // Q factor
    
    // 8. Conectar nodos
    source.connect(bpFilter);
    bpFilter.connect(analyser);
    analyser.connect(offlineCtx.destination);
    
    // 9. Iniciar procesamiento
    source.start();
    
    // 10. Procesar audio offline
    const renderedBuffer = await offlineCtx.startRendering();
    
    // 11. Extraer datos RMS por frames
    const hopSize = 1024; // ~23ms a 44.1kHz
    const rmsData = extractRMS(renderedBuffer, hopSize);
    
    // 12. Detectar onsets/beats
    const { bpm, beatMap } = detectBeats(rmsData, audioBuffer.sampleRate, hopSize);
    
    // 13. Generar envolvente de amplitud de baja resolución
    const peakEnvHop = Math.floor(audioBuffer.sampleRate * 0.02); // 20ms
    const peakEnv = extractRMS(renderedBuffer, peakEnvHop);
    
    // 14. Normalizar envolvente
    const normalizedPeakEnv = normalizeArray(peakEnv);
    
    return {
      bpm,
      beatMap,
      durationMs: audioBuffer.duration * 1000,
      peakEnv: normalizedPeakEnv
    };
  } catch (error) {
    console.error('Error analizando audio:', error);
    throw new Error(`Error al analizar audio: ${error.message}`);
  }
}

/**
 * Convierte un AudioBuffer estéreo a mono
 */
function convertToMono(audioBuffer: AudioBuffer): AudioBuffer {
  const channels = audioBuffer.numberOfChannels;
  if (channels === 1) return audioBuffer; // Ya es mono
  
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const monoBuffer = ctx.createBuffer(1, audioBuffer.length, audioBuffer.sampleRate);
  const monoData = monoBuffer.getChannelData(0);
  
  // Promedio de todos los canales
  for (let i = 0; i < audioBuffer.length; i++) {
    let sum = 0;
    for (let ch = 0; ch < channels; ch++) {
      sum += audioBuffer.getChannelData(ch)[i];
    }
    monoData[i] = sum / channels;
  }
  
  return monoBuffer;
}

/**
 * Extrae valores RMS (Root Mean Square) con un tamaño de ventana específico
 */
function extractRMS(buffer: AudioBuffer, hopSize: number): number[] {
  const data = buffer.getChannelData(0);
  const rmsValues: number[] = [];
  
  for (let i = 0; i < data.length; i += hopSize) {
    let sum = 0;
    const limit = Math.min(i + hopSize, data.length);
    
    for (let j = i; j < limit; j++) {
      sum += data[j] * data[j]; // Cuadrado para RMS
    }
    
    const rms = Math.sqrt(sum / (limit - i));
    rmsValues.push(rms);
  }
  
  return rmsValues;
}

/**
 * Detecta beats y BPM a partir de valores RMS
 */
function detectBeats(rmsData: number[], sampleRate: number, hopSize: number): { bpm: number; beatMap: number[] } {
  // 1. Aplicar función de novedad (diferencia de energía)
  const novelty = computeNovelty(rmsData);
  
  // 2. Extraer picos significativos (posibles beats)
  const peaks = findPeaks(novelty);
  
  // 3. Convertir índices de picos a timestamps en ms
  const peakTimes = peaks.map(idx => (idx * hopSize * 1000) / sampleRate);
  
  // 4. Estimar BPM mediante autocorrelación de intervalos entre picos
  const estimatedBpm = estimateBpm(peakTimes);
  
  // 5. Refinar beatMap para que sea más consistente con el BPM estimado
  const refinedBeatMap = refineBeatMap(peakTimes, estimatedBpm);
  
  return {
    bpm: Math.round(estimatedBpm),
    beatMap: refinedBeatMap
  };
}

/**
 * Calcula la función de novedad (diferencia de energía)
 */
function computeNovelty(rmsData: number[]): number[] {
  const novelty: number[] = [0]; // Primer valor es 0
  
  for (let i = 1; i < rmsData.length; i++) {
    // Diferencia positiva de energía (ignora caídas)
    const diff = Math.max(0, rmsData[i] - rmsData[i-1]);
    novelty.push(diff);
  }
  
  return novelty;
}

/**
 * Encuentra picos en la función de novedad usando umbral adaptativo
 */
function findPeaks(novelty: number[]): number[] {
  const peaks: number[] = [];
  const windowSize = 10; // Ventana para umbral adaptativo (~200ms)
  const sensitivity = 1.3; // Factor de sensibilidad para el umbral
  
  for (let i = 1; i < novelty.length - 1; i++) {
    // Calcular umbral adaptativo basado en ventana local
    const start = Math.max(0, i - windowSize);
    const end = Math.min(novelty.length, i + windowSize);
    let sum = 0;
    for (let j = start; j < end; j++) {
      sum += novelty[j];
    }
    const threshold = (sum / (end - start)) * sensitivity;
    
    // Detectar pico
    if (novelty[i] > threshold && 
        novelty[i] > novelty[i-1] && 
        novelty[i] >= novelty[i+1]) {
      peaks.push(i);
    }
  }
  
  return peaks;
}

/**
 * Estima el BPM usando autocorrelación de intervalos entre picos
 */
function estimateBpm(peakTimes: number[]): number {
  if (peakTimes.length < 4) return 120; // Default si no hay suficientes picos
  
  // 1. Calcular histograma de intervalos entre picos
  const intervals: number[] = [];
  for (let i = 0; i < peakTimes.length - 1; i++) {
    intervals.push(peakTimes[i + 1] - peakTimes[i]);
  }
  
  // 2. Filtrar intervalos muy cortos (<200ms) o muy largos (>2000ms)
  const filteredIntervals = intervals.filter(interval => 
    interval >= 200 && interval <= 2000);
  
  if (filteredIntervals.length < 3) return 120; // Default
  
  // 3. Calcular el intervalo promedio
  const sum = filteredIntervals.reduce((a, b) => a + b, 0);
  const avgInterval = sum / filteredIntervals.length;
  
  // 4. Convertir intervalo (ms) a BPM
  let bpm = 60000 / avgInterval;
  
  // 5. Ajustar BPM al rango 60-180 BPM (doblando o dividiendo si es necesario)
  while (bpm < 60) bpm *= 2;
  while (bpm > 180) bpm /= 2;
  
  return bpm;
}

/**
 * Refina el beatMap para que sea más consistente con el BPM estimado
 */
function refineBeatMap(peakTimes: number[], bpm: number): number[] {
  if (peakTimes.length === 0) return [];
  
  // 1. Calcular intervalo esperado entre beats
  const expectedInterval = 60000 / bpm;
  
  // 2. Comenzar con el primer pico detectado
  const refinedBeats: number[] = [peakTimes[0]];
  let lastBeat = peakTimes[0];
  
  // 3. Para cada siguiente pico, verificar si está cerca de un múltiplo del intervalo esperado
  for (let i = 1; i < peakTimes.length; i++) {
    const currentPeak = peakTimes[i];
    const timeSinceLast = currentPeak - lastBeat;
    
    // Calcular cuántos beats deberían haber ocurrido
    const expectedBeats = Math.round(timeSinceLast / expectedInterval);
    
    if (expectedBeats === 0) continue; // Muy cerca del último beat
    
    // Si está cerca de un múltiplo del intervalo esperado, agregar
    const error = Math.abs(timeSinceLast - (expectedBeats * expectedInterval));
    const errorRatio = error / expectedInterval;
    
    if (errorRatio < 0.2) { // Tolerancia de 20%
      lastBeat = currentPeak;
      refinedBeats.push(currentPeak);
    }
  }
  
  // 4. Asegurar que tenemos suficientes beats
  if (refinedBeats.length < 4 && peakTimes.length >= 4) {
    // Si falló el refinamiento, usar los picos originales
    return peakTimes;
  }
  
  return refinedBeats;
}

/**
 * Normaliza un array de valores al rango 0-1
 */
function normalizeArray(arr: number[]): number[] {
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  const range = max - min;
  
  if (range === 0) return arr.map(() => 0.5);
  
  return arr.map(val => (val - min) / range);
}
