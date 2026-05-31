import { Router } from 'express';
import { executeTool } from '../services/tools.service';
import { ToolName } from '@astracx/shared';

export const toolsRouter = Router();

// ─── POST /tools/invoke ───────────────────────────────────────────────────────

toolsRouter.post('/invoke', async (req, res) => {
  try {
    const { tool, args, sessionId, businessId, customerId } = req.body;

    if (!tool || !sessionId) {
      return res.status(400).json({ error: 'tool and sessionId are required' });
    }

    const result = await executeTool(
      tool as ToolName,
      args || {},
      sessionId,
      businessId || '',
      customerId || ''
    );

    return res.json({ tool, result });
  } catch (err) {
    console.error('[/tools/invoke]', err);
    return res.status(500).json({ error: 'Tool execution failed', message: (err as Error).message });
  }
});
