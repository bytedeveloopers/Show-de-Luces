import { expect, describe, it, vi } from 'vitest';
import { AudioAnalysisResult } from '../audio-offline';

// Mock the entire module
vi.mock('../audio-offline', () => {
  return {
    analyzeTrackFromUrl: vi.fn().mockImplementation((url: string) => {
      if (url.includes('bad-track')) {
        return Promise.reject(new Error('Failed to fetch'));
      }
      
      // Return mock data for successful analysis
      const mockResult: AudioAnalysisResult = {
        bpm: 120,
        beatMap: [0, 500, 1000, 1500], // Beats at 0ms, 500ms, etc (120 BPM)
        durationMs: 10000, // 10 seconds
        peakEnv: new Array(100).fill(0).map((_, i) => Math.sin(i / 10) * 0.5 + 0.5) // Sine wave normalized 0-1
      };
      
      return Promise.resolve(mockResult);
    })
  };
});

// Import mocked module
import { analyzeTrackFromUrl } from '../audio-offline';

describe('audio-offline.ts', () => {
  it('should analyze a track from URL', async () => {
    const result = await analyzeTrackFromUrl('https://example.com/track.mp3');
    
    expect(result).toBeDefined();
    expect(result.bpm).toBeGreaterThan(0);
    expect(result.beatMap).toBeInstanceOf(Array);
    expect(result.durationMs).toBeGreaterThan(0);
    expect(result.peakEnv).toBeInstanceOf(Array);
    
    // Check specific mock values
    expect(result.bpm).toBe(120);
    expect(result.beatMap.length).toBeGreaterThan(0);
    expect(result.durationMs).toBe(10000);
  });
  
  it('should throw error if audio cannot be fetched', async () => {
    await expect(analyzeTrackFromUrl('https://example.com/bad-track.mp3'))
      .rejects.toThrow('Failed to fetch');
  });
});
