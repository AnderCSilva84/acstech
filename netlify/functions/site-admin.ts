import type { Config } from '@netlify/functions';
import { handleSiteRequest } from './_shared/site-content-service';
export default handleSiteRequest;
export const config:Config={path:['/api/site-admin/content','/api/site-admin/preview','/api/site-admin/campaign','/api/site-admin/products','/api/site-admin/publish','/api/site-admin/unpublish','/api/site-admin/rollback','/api/site-admin/media','/api/site-admin/media/:id']};
