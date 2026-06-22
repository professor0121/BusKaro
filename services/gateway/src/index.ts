import app from './app';
import { logger } from './utils/logger';

const PORT = process.env.PORT || 3010;

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Gateway service started successfully');
});
