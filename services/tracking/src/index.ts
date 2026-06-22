import app from './app';
import { logger } from './utils/logger';

const PORT = process.env.PORT || 3005;

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Tracking service started successfully');
});
