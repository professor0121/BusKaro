import app from './app';
import { logger } from './utils/logger';

const PORT = process.env.PORT || 3003;

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Payment service started successfully');
});
