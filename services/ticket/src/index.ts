import app from './app';
import { logger } from './utils/logger';

const PORT = process.env.PORT || 3004;

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Ticket service started successfully');
});
