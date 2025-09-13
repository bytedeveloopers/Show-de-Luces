// vitest.setup.ts
import { vi } from 'vitest';

// Create a proper audio buffer mock
const createMockAudioBuffer = () => {
  const channelData = new Float32Array(44100).fill(0.1);
  
  return {
    duration: 10,
    length: 44100,
    numberOfChannels: 2,
    sampleRate: 44100,
    getChannelData: () => channelData
  };
};

// Mock window.AudioContext
class MockAudioContext {
  constructor() {}
  
  decodeAudioData() { 
    return Promise.resolve(createMockAudioBuffer()); 
  }
  
  createBuffer() { 
    return createMockAudioBuffer();
  }
}

// Mock window.OfflineAudioContext
class MockOfflineAudioContext {
  constructor() {}
  
  createBufferSource() { 
    return { 
      buffer: createMockAudioBuffer(),
      connect: vi.fn(),
      start: vi.fn()
    }; 
  }
  
  createAnalyser() { 
    return {
      fftSize: 2048,
      smoothingTimeConstant: 0.3,
      connect: vi.fn()
    };
  }
  
  createBiquadFilter() {
    return {
      type: 'bandpass',
      frequency: { value: 120 },
      Q: { value: 1.0 },
      connect: vi.fn()
    };
  }
  
  get destination() { 
    return {}; 
  }
  
  startRendering() { 
    const buffer = createMockAudioBuffer();
    
    // Add a sinusoidal pattern for realistic beat detection
    const data = new Float32Array(buffer.length);
    for (let i = 0; i < data.length; i++) {
      // Create a beat every 0.5 seconds (120 BPM)
      data[i] = Math.sin(i / (buffer.sampleRate / 2)) * 0.5;
    }
    
    return Promise.resolve({
      getChannelData: () => data,
      length: buffer.length,
      numberOfChannels: 1,
      sampleRate: buffer.sampleRate
    });
  }
}

// Define window object with audio context mocks
Object.defineProperty(global, 'window', {
  value: {
    AudioContext: MockAudioContext,
    webkitAudioContext: MockAudioContext,
    OfflineAudioContext: MockOfflineAudioContext
  }
});

// Make window available in the global scope
global.window = global.window || {
  AudioContext: MockAudioContext,
  webkitAudioContext: MockAudioContext,
  OfflineAudioContext: MockOfflineAudioContext
};

// @ts-ignore - TypeScript doesn't like us adding these to global
global.AudioContext = global.window.AudioContext;
// @ts-ignore
global.webkitAudioContext = global.window.webkitAudioContext;
// @ts-ignore
global.OfflineAudioContext = global.window.OfflineAudioContext;

// Mocking fetch globally
global.fetch = vi.fn();
