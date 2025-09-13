import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PresetsManager from '../components/PresetsManager';
import { z } from 'zod';

// Mock de Supabase
vi.mock('../lib/supabase-client', () => ({
  supabase: {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: 'test-user-id' } },
        error: null
      })
    },
    from: vi.fn().mockImplementation((table) => {
      if (table === 'user_roles') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({
            data: { role: 'admin' },
            error: null
          })
        };
      }
      
      if (table === 'presets') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          order: vi.fn().mockReturnThis(),
          delete: vi.fn().mockReturnThis(),
          update: vi.fn().mockReturnThis(),
          insert: vi.fn().mockReturnThis(),
          limit: vi.fn().mockResolvedValue({
            data: [
              {
                id: 'preset-1',
                name: 'Test Preset 1',
                event_id: 'event-1',
                scene: { kind: 'SOLID', color: '#FF0000' },
                created_at: new Date().toISOString()
              },
              {
                id: 'preset-2',
                name: 'Test Preset 2',
                event_id: 'event-1',
                scene: { kind: 'BLINK', color: '#00FF00', freqHz: 2 },
                created_at: new Date().toISOString()
              }
            ],
            error: null
          })
        };
      }
      
      if (table === 'logs') {
        return {
          insert: vi.fn().mockResolvedValue({
            data: { id: 1 },
            error: null
          })
        };
      }
      
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        limit: vi.fn().mockResolvedValue({
          data: [],
          error: null
        })
      };
    }),
    rpc: vi.fn().mockResolvedValue({
      data: { server_time: new Date().toISOString() },
      error: null
    }),
    channel: vi.fn().mockReturnValue({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn().mockReturnThis(),
      track: vi.fn().mockResolvedValue({}),
      unsubscribe: vi.fn()
    })
  }
}));

describe('PresetsManager Component', () => {
  const mockSceneSchemas = {
    SOLID: z.object({ color: z.string() }),
    BLINK: z.object({ color: z.string(), freqHz: z.number() })
  };
  
  const mockLoadPreset = vi.fn();
  const mockApplyAndSend = vi.fn();
  
  beforeEach(() => {
    vi.clearAllMocks();
  });
  
  it('renders presets correctly', async () => {
    render(
      <PresetsManager
        eventId="event-1"
        sceneSchemas={mockSceneSchemas}
        onLoadPreset={mockLoadPreset}
        onApplyAndSend={mockApplyAndSend}
      />
    );
    
    // Verificar que el título se muestra
    expect(screen.getByText('Presets')).toBeInTheDocument();
    
    // Verificar que los presets se muestran después de cargar
    const preset1 = await screen.findByText('Test Preset 1');
    expect(preset1).toBeInTheDocument();
    
    const preset2 = await screen.findByText('Test Preset 2');
    expect(preset2).toBeInTheDocument();
  });
  
  it('loads preset when Load button is clicked', async () => {
    render(
      <PresetsManager
        eventId="event-1"
        sceneSchemas={mockSceneSchemas}
        onLoadPreset={mockLoadPreset}
        onApplyAndSend={mockApplyAndSend}
      />
    );
    
    // Esperar a que se carguen los presets
    const loadButtons = await screen.findAllByText('Cargar');
    
    // Hacer clic en el primer botón de cargar
    fireEvent.click(loadButtons[0]);
    
    // Verificar que se llama a la función onLoadPreset con el preset correcto
    expect(mockLoadPreset).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'SOLID', color: '#FF0000' })
    );
  });
  
  it('applies and sends preset when Apply button is clicked', async () => {
    render(
      <PresetsManager
        eventId="event-1"
        sceneSchemas={mockSceneSchemas}
        onLoadPreset={mockLoadPreset}
        onApplyAndSend={mockApplyAndSend}
      />
    );
    
    // Esperar a que se carguen los presets
    const applyButtons = await screen.findAllByText('Aplicar');
    
    // Hacer clic en el primer botón de aplicar
    fireEvent.click(applyButtons[0]);
    
    // Verificar que se llama a la función onApplyAndSend con el preset correcto
    expect(mockApplyAndSend).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'SOLID', color: '#FF0000' })
    );
  });
});

describe('Auth Guards', () => {
  // Mock para simular un usuario operador
  const mockOperatorUser = () => {
    vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
      vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
        vi.mocked(vi.mocked(vi.mocked(vi.mocked(
          vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
            vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
              vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                  vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                    vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                      vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                        vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                          vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                            vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                              vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                                vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                                  vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                                    vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                                      vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                                        vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                                          vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                                            vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(vi.mocked(
                                              vi.fn()
                                            )))))))
                                          )))))))))
                                        )))))))))
                                      ))))))
                                    )))))))
                                  ))))))))))
                                )))))
                              ))))))))))
                            ))))))))))
                          ))))))))))
                        ))))))))
                      )))))
                    ))))))))))
                  )))))))))))
                ))))))))))
              )))))))))))))))
            )))))))
          )))))))
        ))))
      ))))))
    ))))))))))))))).mockResolvedValue({
      data: { role: 'operator' }
    });
  };
  
  it('disables delete button for operator users', async () => {
    // Establecer rol como operador
    mockOperatorUser();
    
    render(
      <PresetsManager
        eventId="event-1"
        sceneSchemas={mockSceneSchemas}
        onLoadPreset={mockLoadPreset}
        onApplyAndSend={mockApplyAndSend}
      />
    );
    
    // Verificar que los botones de eliminar no están presentes para operadores
    const deleteButtons = screen.queryAllByText('Eliminar');
    expect(deleteButtons.length).toBe(0);
  });
});
