import { describe, it, expect, vi } from 'vitest';
import { requirePro } from '../../src/middleware/requirePro.js';

describe('requirePro', () => {
  it('allows pro users', () => {
    const req = {
      user: {
        plan: 'PRO',
      },
    };

    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };

    const next = vi.fn();

    requirePro(req as any, res as any, next);

    expect(next).toHaveBeenCalledOnce();
  });
});

it('rejects non-pro users', () => {
  const req = {
    user: {
      plan: 'FREE',
    },
  };

  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  };

  const next = vi.fn();

  requirePro(req as any, res as any, next);

  expect(res.status).toHaveBeenCalledWith(403);

  expect(res.json).toHaveBeenCalledWith({
    error: 'Upgrade to PRO to access this feature',
  });

  expect(next).not.toHaveBeenCalled();
});
