import app from './app';
import { logger } from './utils/logger';

const PORT = process.env.PORT || 3007;

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Admin service started successfully');
});
