import app from './app';
import { logger } from './utils/logger';

const PORT = process.env.PORT || 3006;

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Notification service started successfully');
});
