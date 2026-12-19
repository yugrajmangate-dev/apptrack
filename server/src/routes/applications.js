import { Router } from 'express';
import * as c from '../controllers/applicationController.js';

export const applicationsRouter = Router();

applicationsRouter.get('/summary', c.summary); // before '/:id', or "summary" would be read as an id
applicationsRouter.get('/', c.list);
applicationsRouter.post('/', c.create);
applicationsRouter.get('/:id', c.get);
applicationsRouter.patch('/:id', c.update);
applicationsRouter.delete('/:id', c.remove);
